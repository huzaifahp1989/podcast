import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getMasjid, type Masjid, fetchAndUpsertMasjidTimes, addOrUpdateMasjid, uploadTimetable } from '@/lib/dataApi'
import { Sunrise, Sun, SunMedium, Sunset, Moon, CalendarDays, ExternalLink, MapPin } from 'lucide-react'
import { getBlob, saveBlob } from '@/lib/timetableCache'

export default function MasjidTimetablePage() {
  const { cityId, masjidId } = useParams()
  const [masjid, setMasjid] = useState<Masjid | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerUrl, setViewerUrl] = useState<string | null>(null)
  const [viewerTitle, setViewerTitle] = useState<string>('Timetable')
  const [editOpen, setEditOpen] = useState(false)
  const [edit, setEdit] = useState({ fajr: '', zuhr: '', asr: '', maghrib: '', isha: '', jummah_1: '', jummah_2: '' })
  const cacheKey = useMemo(() => `${cityId}/${masjidId}`, [cityId, masjidId])
  const dates = useMemo(() => {
    const d = new Date()
    const greg = d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    const hijri = 'Jamadul Ula 30'
    return { greg, hijri }
  }, [])
  const displayMasjid = useMemo(() => {
    if (!masjid) return null
    const ws = masjid.weekly_schedule || {}
    const today = new Date()
    const start = ws.week_start ? new Date(ws.week_start) : null
    const end = ws.week_end ? new Date(ws.week_end) : null
    const active = start && end && today >= start && today <= end
    if (!active) return masjid
    return {
      ...masjid,
      fajr: ws.fajr || masjid.fajr,
      zuhr: ws.zuhr || masjid.zuhr,
      asr: ws.asr || masjid.asr,
      maghrib: ws.maghrib || masjid.maghrib,
      isha: ws.isha || masjid.isha,
      jummah_1: ws.jummah_1 || masjid.jummah_1,
      jummah_2: ws.jummah_2 || masjid.jummah_2,
    }
  }, [masjid])

  useEffect(() => {
    const run = async () => {
      if (!cityId || !masjidId) return
      setLoading(true)
      setError(null)
      try {
        const m = await getMasjid(cityId, masjidId)
        if (m) setMasjid(m as Masjid)
        else setError('Masjid not found')
      } catch (e: any) {
        setError('Failed to load timetable')
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [cityId, masjidId])

  useEffect(() => {
    const run = async () => {
      if (!cityId || !masjidId) return
      if (!masjid?.timetable_url) return
      const ws = masjid?.weekly_schedule || {}
      const today = new Date()
      const start = ws.week_start ? new Date(ws.week_start) : null
      const end = ws.week_end ? new Date(ws.week_end) : null
      const active = start && end && today >= start && today <= end
      if (active) return
      const hasAny = Boolean(masjid.fajr || masjid.zuhr || masjid.asr || masjid.maghrib || masjid.isha || masjid.jummah_1 || masjid.jummah_2)
      if (hasAny) return
      setLoading(true)
      try {
        await fetchAndUpsertMasjidTimes(cityId!, masjidId!, masjid.timetable_url!)
        const m = await getMasjid(cityId!, masjidId!)
        if (m) setMasjid(m as Masjid)
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [cityId, masjidId, masjid?.timetable_url])

  const openViewer = async (url: string, title: string, key?: string) => {
    setViewerTitle(title)
    if (!url) return
    try {
      const cached = await getBlob(key ? `${cacheKey}/${key}` : cacheKey)
      if (cached) {
        const obj = URL.createObjectURL(cached)
        setViewerUrl(obj)
        setViewerOpen(true)
        return
      }
    } catch {}
    try {
      const res = await fetch(url)
      if (res.ok) {
        const blob = await res.blob()
        await saveBlob(key ? `${cacheKey}/${key}` : cacheKey, blob)
        const obj = URL.createObjectURL(blob)
        setViewerUrl(obj)
        setViewerOpen(true)
      } else {
        setViewerUrl(url)
        setViewerOpen(true)
      }
    } catch {
      setViewerUrl(url)
      setViewerOpen(true)
    }
  }

  const isPdf = (u: string) => u.toLowerCase().endsWith('.pdf') || u.toLowerCase().includes('application/pdf')

  const openDirections = () => {
    const q = encodeURIComponent(masjid?.address || '')
    window.open(`https://www.google.com/maps/search/?api=1&query=${q}`, '_blank')
  }

  const visitWebsite = () => {
    if (masjid?.website) window.open(masjid.website, '_blank')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-blue-50">
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-white">
        <div className="container mx-auto px-4 pt-24 pb-12">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">{masjid?.name || 'Masjid'}</h1>
              <div className="text-white/90">{masjid?.address}</div>
            </div>
            <div className="hidden md:block text-sm text-white/80">Accurate Salah times & resources</div>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 pb-16">
        {loading ? (
          <div className="space-y-4">
            <div className="h-10 bg-blue-100/60 rounded-xl animate-pulse" />
            <div className="h-40 bg-blue-100/60 rounded-xl animate-pulse" />
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3">{error}</div>
        ) : masjid ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="hidden">
                <div className="text-blue-900 font-bold">{masjid.name}</div>
                <div className="text-blue-700">{masjid.address}</div>
              </div>
              <div className="flex items-center space-x-2">
                <button onClick={openDirections} className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 shadow-sm">Directions</button>
                {masjid.website && (
                  <button onClick={visitWebsite} className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 shadow-sm inline-flex items-center space-x-2">
                    <ExternalLink className="w-4 h-4" />
                    <span>Visit Website</span>
                  </button>
                )}
                {cityId && masjidId && masjid.timetable_url && (
                  <button
                    onClick={async () => {
                      try {
                        setLoading(true)
                        await fetchAndUpsertMasjidTimes(cityId!, masjidId!, masjid.timetable_url!)
                        const m = await getMasjid(cityId!, masjidId!)
                        if (m) setMasjid(m as Masjid)
                      } finally {
                        setLoading(false)
                      }
                    }}
                    className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 shadow-sm"
                  >
                    Refresh Times
                  </button>
                )}
                {cityId && masjidId && (
                  <button
                    onClick={() => { setEditOpen(true); setEdit({ fajr: masjid.fajr || '', zuhr: masjid.zuhr || '', asr: masjid.asr || '', maghrib: masjid.maghrib || '', isha: masjid.isha || '', jummah_1: masjid.jummah_1 || '', jummah_2: masjid.jummah_2 || '' }) }}
                    className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 shadow-sm"
                  >
                    Set Times
                  </button>
                )}
                {cityId && masjidId && (
                  <button
                    onClick={async () => {
                      if (!cityId || !masjidId || !masjid) return
                      const d = new Date()
                      const day = d.getDay() // 0 Sun .. 6 Sat
                      const mondayOffset = (day === 0) ? -6 : (1 - day)
                      const sundayOffset = (day === 0) ? 0 : (7 - day)
                      const start = new Date(d)
                      start.setDate(d.getDate() + mondayOffset)
                      const end = new Date(d)
                      end.setDate(d.getDate() + sundayOffset)
                      const toIsoDate = (x: Date) => `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`
                      setLoading(true)
                      try {
                        const payload = {
                          name: masjid.name,
                          address: masjid.address || '',
                          website: masjid.website || '',
                          stream_url: masjid.stream_url || '',
                          timetable_url: masjid.timetable_url || '',
                          fajr: masjid.fajr || '',
                          zuhr: masjid.zuhr || '',
                          asr: masjid.asr || '',
                          maghrib: masjid.maghrib || '',
                          isha: masjid.isha || '',
                          jummah_1: masjid.jummah_1 || '',
                          jummah_2: masjid.jummah_2 || '',
                          timetable_pdf_url: masjid.timetable_pdf_url || '',
                          pdf_urls: masjid.pdf_urls || {},
                          weekly_schedule: {
                            week_start: toIsoDate(start),
                            week_end: toIsoDate(end),
                            fajr: masjid.fajr || '',
                            zuhr: masjid.zuhr || '',
                            asr: masjid.asr || '',
                            maghrib: masjid.maghrib || '',
                            isha: masjid.isha || '',
                            jummah_1: masjid.jummah_1 || '',
                            jummah_2: masjid.jummah_2 || '',
                          }
                        }
                        await addOrUpdateMasjid(cityId!, masjidId!, payload)
                        const m = await getMasjid(cityId!, masjidId!)
                        if (m) setMasjid(m as Masjid)
                      } finally {
                        setLoading(false)
                      }
                    }}
                    className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 shadow-sm"
                    title="Apply this week's schedule"
                  >
                    Apply Weekly
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
              <div className="flex items-center space-x-2 text-blue-900 font-semibold"><CalendarDays className="w-5 h-5" /><span>Today</span></div>
              <div className="text-blue-700">{dates.greg}{dates.hijri ? ` • ${dates.hijri}` : ''}</div>
              {(masjid.receiver_frequency || masjid.receiver_tone) && (
                <div className="text-blue-700 text-sm mt-1">Receiver {masjid.receiver_frequency ? `${masjid.receiver_frequency} MHz` : ''}{masjid.receiver_frequency && masjid.receiver_tone ? ' • ' : ''}{masjid.receiver_tone ? `Tone ${masjid.receiver_tone}` : ''}</div>
              )}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
                <div className="flex items-center space-x-2 text-blue-900 font-semibold"><Sunrise className="w-5 h-5" /><span>Fajr</span></div>
                <div className="text-blue-700">{displayMasjid?.fajr || '-'}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
                <div className="flex items-center space-x-2 text-blue-900 font-semibold"><Sun className="w-5 h-5" /><span>Zuhr</span></div>
                <div className="text-blue-700">{displayMasjid?.zuhr || '-'}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
                <div className="flex items-center space-x-2 text-blue-900 font-semibold"><SunMedium className="w-5 h-5" /><span>Asr</span></div>
                <div className="text-blue-700">{displayMasjid?.asr || '-'}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
                <div className="flex items-center space-x-2 text-blue-900 font-semibold"><Sunset className="w-5 h-5" /><span>Maghrib</span></div>
                <div className="text-blue-700">{displayMasjid?.maghrib || '-'}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
                <div className="flex items-center space-x-2 text-blue-900 font-semibold"><Moon className="w-5 h-5" /><span>Isha</span></div>
                <div className="text-blue-700">{displayMasjid?.isha || '-'}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
                <div className="flex items-center space-x-2 text-blue-900 font-semibold"><CalendarDays className="w-5 h-5" /><span>Jummah 1</span></div>
                <div className="text-blue-700">{displayMasjid?.jummah_1 || '-'}</div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
                <div className="flex items-center space-x-2 text-blue-900 font-semibold"><CalendarDays className="w-5 h-5" /><span>Jummah 2</span></div>
                <div className="text-blue-700">{displayMasjid?.jummah_2 || '-'}</div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="text-blue-900 font-semibold mb-2">Upload Timetable (PDF)</div>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={async (e) => {
                    const f = e.target.files?.[0] || null
                    if (!f || !cityId || !masjidId || !masjid) return
                    setLoading(true)
                    try {
                      const url = await uploadTimetable(cityId!, masjidId!, f)
                      const payload = {
                        name: masjid.name,
                        address: masjid.address || '',
                        website: masjid.website || '',
                        stream_url: masjid.stream_url || '',
                        timetable_url: url,
                        fajr: masjid.fajr || '',
                        zuhr: masjid.zuhr || '',
                        asr: masjid.asr || '',
                        maghrib: masjid.maghrib || '',
                        isha: masjid.isha || '',
                        jummah_1: masjid.jummah_1 || '',
                        jummah_2: masjid.jummah_2 || '',
                        timetable_pdf_url: url,
                        pdf_urls: masjid.pdf_urls || {},
                        weekly_schedule: masjid.weekly_schedule || undefined,
                      }
                      await addOrUpdateMasjid(cityId!, masjidId!, payload)
                      const m = await getMasjid(cityId!, masjidId!)
                      if (m) setMasjid(m as Masjid)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  className="w-full border border-blue-200 rounded-lg px-3 py-2"
                />
              </div>
              {masjid.timetable_pdf_url && (
                <button onClick={() => openViewer(masjid.timetable_pdf_url!, 'Full Timetable') } className="bg-blue-600 text-white rounded-lg px-4 py-2 shadow hover:shadow-md">Open Timetable PDF</button>
              )}
              {masjid.timetable_pdf_url && (
                <button
                  onClick={async () => {
                    if (!cityId || !masjidId || !masjid.timetable_pdf_url) return
                    setLoading(true)
                    try {
                      await fetchAndUpsertMasjidTimes(cityId!, masjidId!, masjid.timetable_pdf_url!)
                      const m = await getMasjid(cityId!, masjidId!)
                      if (m) setMasjid(m as Masjid)
                    } finally {
                      setLoading(false)
                    }
                  }}
                  className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm"
                >
                  Generate Today's Times
                </button>
              )}
              {masjid.pdf_urls?.fajr && (
                <button onClick={() => openViewer(masjid.pdf_urls!.fajr!, 'Fajr Timetable', 'fajr') } className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm">Open Fajr PDF</button>
              )}
              {masjid.pdf_urls?.zuhr && (
                <button onClick={() => openViewer(masjid.pdf_urls!.zuhr!, 'Zuhr Timetable', 'zuhr') } className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm">Open Zuhr PDF</button>
              )}
              {masjid.pdf_urls?.asr && (
                <button onClick={() => openViewer(masjid.pdf_urls!.asr!, 'Asr Timetable', 'asr') } className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm">Open Asr PDF</button>
              )}
              {masjid.pdf_urls?.maghrib && (
                <button onClick={() => openViewer(masjid.pdf_urls!.maghrib!, 'Maghrib Timetable', 'maghrib') } className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm">Open Maghrib PDF</button>
              )}
              {masjid.pdf_urls?.isha && (
                <button onClick={() => openViewer(masjid.pdf_urls!.isha!, 'Isha Timetable', 'isha') } className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm">Open Isha PDF</button>
              )}
              {masjid.pdf_urls?.jummah_1 && (
                <button onClick={() => openViewer(masjid.pdf_urls!.jummah_1!, 'Jummah 1 Timetable', 'jummah_1') } className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm">Open Jummah 1 PDF</button>
              )}
              {masjid.pdf_urls?.jummah_2 && (
                <button onClick={() => openViewer(masjid.pdf_urls!.jummah_2!, 'Jummah 2 Timetable', 'jummah_2') } className="bg-white text-blue-700 border border-blue-200 rounded-lg px-4 py-2 shadow-sm">Open Jummah 2 PDF</button>
              )}
            </div>

            {viewerOpen && viewerUrl && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={() => setViewerOpen(false)}>
                <div className="bg-white rounded-xl shadow-lg w-full max-w-4xl h-[80vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
                  {isPdf(viewerUrl) ? (
                    <iframe src={viewerUrl} className="w-full h-full" title={viewerTitle} />
                  ) : (
                    <img src={viewerUrl} alt={viewerTitle} className="w-full h-full object-contain bg-black" />
                  )}
                </div>
              </div>
            )}
            {editOpen && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={() => setEditOpen(false)}>
                <div className="bg-white rounded-xl shadow-lg w-full max-w-lg p-4" onClick={(e) => e.stopPropagation()}>
                  <div className="text-blue-900 font-semibold mb-3">Set Times</div>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <input value={edit.fajr} onChange={(e) => setEdit((s) => ({ ...s, fajr: e.target.value }))} placeholder="Fajr" className="border border-blue-200 rounded-lg px-3 py-2" />
                    <input value={edit.zuhr} onChange={(e) => setEdit((s) => ({ ...s, zuhr: e.target.value }))} placeholder="Zuhr" className="border border-blue-200 rounded-lg px-3 py-2" />
                    <input value={edit.asr} onChange={(e) => setEdit((s) => ({ ...s, asr: e.target.value }))} placeholder="Asr" className="border border-blue-200 rounded-lg px-3 py-2" />
                    <input value={edit.maghrib} onChange={(e) => setEdit((s) => ({ ...s, maghrib: e.target.value }))} placeholder="Maghrib" className="border border-blue-200 rounded-lg px-3 py-2" />
                    <input value={edit.isha} onChange={(e) => setEdit((s) => ({ ...s, isha: e.target.value }))} placeholder="Isha" className="border border-blue-200 rounded-lg px-3 py-2" />
                    <input value={edit.jummah_1} onChange={(e) => setEdit((s) => ({ ...s, jummah_1: e.target.value }))} placeholder="Jummah 1" className="border border-blue-200 rounded-lg px-3 py-2" />
                    <input value={edit.jummah_2} onChange={(e) => setEdit((s) => ({ ...s, jummah_2: e.target.value }))} placeholder="Jummah 2" className="border border-blue-200 rounded-lg px-3 py-2" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <input type="date" id="week_start" className="border border-blue-200 rounded-lg px-3 py-2" />
                    <input type="date" id="week_end" className="border border-blue-200 rounded-lg px-3 py-2" />
                  </div>
                  <div className="flex items-center justify-end space-x-2">
                    <button onClick={() => setEditOpen(false)} className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2">Cancel</button>
                    <button
                      onClick={async () => {
                        if (!cityId || !masjidId || !masjid) return
                        setLoading(true)
                        try {
                          const startEl = document.getElementById('week_start') as HTMLInputElement | null
                          const endEl = document.getElementById('week_end') as HTMLInputElement | null
                          const week_start = (startEl?.value || '')
                          const week_end = (endEl?.value || '')
                          const payload = {
                            name: masjid.name,
                            address: masjid.address || '',
                            website: masjid.website || '',
                            stream_url: masjid.stream_url || '',
                            timetable_url: masjid.timetable_url || '',
                            fajr: edit.fajr || '',
                            zuhr: edit.zuhr || '',
                            asr: edit.asr || '',
                            maghrib: edit.maghrib || '',
                            isha: edit.isha || '',
                            jummah_1: edit.jummah_1 || '',
                            jummah_2: edit.jummah_2 || '',
                            timetable_pdf_url: masjid.timetable_pdf_url || '',
                            pdf_urls: masjid.pdf_urls || {},
                            weekly_schedule: (week_start && week_end) ? { week_start, week_end, fajr: edit.fajr || '', zuhr: edit.zuhr || '', asr: edit.asr || '', maghrib: edit.maghrib || '', isha: edit.isha || '', jummah_1: edit.jummah_1 || '', jummah_2: edit.jummah_2 || '' } : (masjid.weekly_schedule || {}),
                          }
                          await addOrUpdateMasjid(cityId!, masjidId!, payload)
                          const m = await getMasjid(cityId!, masjidId!)
                          if (m) setMasjid(m as Masjid)
                          setEditOpen(false)
                        } finally {
                          setLoading(false)
                        }
                      }}
                      className="bg-blue-600 text-white rounded-lg px-3 py-2"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            )}
            {masjid.stream_url && (
              <div>
                <a href={masjid.stream_url} target="_blank" rel="noreferrer" className="inline-flex items-center space-x-2 bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 shadow-sm">
                  <span>Listen Live</span>
                </a>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
