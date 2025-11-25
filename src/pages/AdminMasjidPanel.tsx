import { useCallback, useEffect, useState } from 'react'
import { addCity as apiAddCity, addOrUpdateMasjid as apiAddOrUpdateMasjid, deleteMasjid as apiDeleteMasjid, listCities as apiListCities, listMasjids as apiListMasjids, uploadTimetable, uploadTimetableForPrayer, importLeicesterFromSalaahTimes, bulkUpsertMasjidTimes, type PrayerKey, autoImportLeicester, autoImportFromUrl, fetchAndUpsertMasjidTimes } from '@/lib/dataApi'
import { Lock, Plus, Trash2, Edit3 } from 'lucide-react'

type City = { id: string; name: string; region?: string; country: string }
type Masjid = {
  id: string
  name: string
  address?: string
  website?: string
  stream_url?: string
  timetable_url?: string
  receiver_frequency?: string
  receiver_tone?: string
  fajr?: string
  zuhr?: string
  asr?: string
  maghrib?: string
  isha?: string
  jummah_1?: string
  jummah_2?: string
  timetable_pdf_url?: string
  pdf_urls?: {
    fajr?: string
    zuhr?: string
    asr?: string
    maghrib?: string
    isha?: string
    jummah_1?: string
    jummah_2?: string
  }
}

const ADMIN_PASSWORD = 'admin123'

export default function AdminMasjidPanel() {
  const [authed, setAuthed] = useState(false)
  const [inputPass, setInputPass] = useState('')
  const [cities, setCities] = useState<City[]>([])
  const [selectedCityId, setSelectedCityId] = useState('')
  const [masjids, setMasjids] = useState<Masjid[]>([])

  const [cityForm, setCityForm] = useState({ name: '', region: '', country: '' })
  const [masjidForm, setMasjidForm] = useState<Masjid & { file?: File | null }>({
    id: '', name: '', address: '', website: '', stream_url: '', timetable_url: '', receiver_frequency: '', receiver_tone: '', fajr: '', zuhr: '', asr: '', maghrib: '', isha: '', jummah_1: '', jummah_2: '', timetable_pdf_url: '', pdf_urls: {}, file: null,
  })
  const [html, setHtml] = useState('')
  const [prayerKey, setPrayerKey] = useState<PrayerKey>('fajr')
  const [importCityName, setImportCityName] = useState('Leicester')
  const [importRegion, setImportRegion] = useState('Leicestershire')
  const [importCountry, setImportCountry] = useState('UK')
  const [importUrl, setImportUrl] = useState('https://www.salaahtimes.co.uk/Timetable/NextPrayerTime')
  const [editingMasjidId, setEditingMasjidId] = useState<string | null>(null)
  const [status, setStatus] = useState('')

  const authenticate = () => {
    if (inputPass === ADMIN_PASSWORD) {
      setAuthed(true)
      try { sessionStorage.setItem('admin_ok', '1') } catch {}
    } else setStatus('Invalid password')
  }

  const loadCities = useCallback(async () => {
    const list = await apiListCities()
    setCities(list as City[])
    if (!selectedCityId && list[0]) setSelectedCityId(list[0].id)
  }, [selectedCityId])

  const loadMasjids = useCallback(async (cityId: string) => {
    const list = await apiListMasjids(cityId)
    setMasjids(list as Masjid[])
  }, [])

  useEffect(() => { if (authed) loadCities() }, [authed, loadCities])
  useEffect(() => { if (selectedCityId) loadMasjids(selectedCityId) }, [selectedCityId, loadMasjids])
  useEffect(() => { try { if (sessionStorage.getItem('admin_ok') === '1') setAuthed(true) } catch {} }, [])

  const addCity = async () => {
    setStatus('Adding city...')
    await apiAddCity({ name: cityForm.name.trim(), region: cityForm.region.trim(), country: cityForm.country.trim() })
    setCityForm({ name: '', region: '', country: '' })
    await loadCities()
    setStatus('City added')
  }

  const addOrUpdateMasjid = async () => {
    if (!selectedCityId) return
    setStatus(editingMasjidId ? 'Updating masjid...' : 'Adding masjid...')
    let targetId = editingMasjidId || ''
    if (!editingMasjidId) {
      targetId = String(Date.now())
    }
    let timetableUrl = masjidForm.timetable_pdf_url || ''
    const file = masjidForm.file || null
    if (file) {
      timetableUrl = await uploadTimetable(selectedCityId, targetId, file)
    }
    const pdfs: NonNullable<Masjid['pdf_urls']> = { ...(masjidForm.pdf_urls || {}) }
      const payload = {
        name: masjidForm.name.trim(),
        address: masjidForm.address?.trim() || '',
        website: masjidForm.website?.trim() || '',
        stream_url: masjidForm.stream_url || '',
        timetable_url: masjidForm.timetable_url || '',
        receiver_frequency: masjidForm.receiver_frequency || '',
        receiver_tone: masjidForm.receiver_tone || '',
        fajr: masjidForm.fajr || '',
        zuhr: masjidForm.zuhr || '',
        asr: masjidForm.asr || '',
        maghrib: masjidForm.maghrib || '',
        isha: masjidForm.isha || '',
      jummah_1: masjidForm.jummah_1 || '',
      jummah_2: masjidForm.jummah_2 || '',
      timetable_pdf_url: timetableUrl,
      pdf_urls: pdfs,
    }
    await apiAddOrUpdateMasjid(selectedCityId, editingMasjidId, payload)
    setMasjidForm({ id: '', name: '', address: '', website: '', stream_url: '', timetable_url: '', receiver_frequency: '', receiver_tone: '', fajr: '', zuhr: '', asr: '', maghrib: '', isha: '', jummah_1: '', jummah_2: '', timetable_pdf_url: '', pdf_urls: {}, file: null })
    setEditingMasjidId(null)
    await loadMasjids(selectedCityId)
    setStatus(editingMasjidId ? 'Masjid updated' : 'Masjid added')
  }

  const startEditMasjid = (m: Masjid) => {
    setEditingMasjidId(m.id)
    setMasjidForm({ ...m, file: null })
  }

  const deleteMasjid = async (m: Masjid) => {
    if (!selectedCityId) return
    setStatus('Deleting masjid...')
    await apiDeleteMasjid(selectedCityId, m.id)
    await loadMasjids(selectedCityId)
    setStatus('Masjid deleted')
  }

  if (!authed) {
    return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-blue-50 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg border border-blue-100 p-6 w-full max-w-md">
          <div className="flex items-center space-x-2 mb-4">
            <Lock className="w-5 h-5 text-blue-700" />
            <div className="text-blue-900 font-semibold">Admin Access</div>
          </div>
          <input
            type="password"
            value={inputPass}
            onChange={(e) => setInputPass(e.target.value)}
            placeholder="Enter admin password"
            className="w-full border border-blue-200 rounded-lg px-3 py-2 mb-3"
          />
          {status && <div className="text-red-700 text-sm mb-3">{status}</div>}
          <button onClick={authenticate} className="w-full bg-blue-600 text-white rounded-lg px-3 py-2">Login</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-blue-50">
      <div className="container mx-auto px-4 pt-24 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-blue-900">Admin Masjid Panel</h1>
          <button onClick={() => { try { sessionStorage.removeItem('admin_ok') } catch {} ; setAuthed(false) }} className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2">Logout</button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
            <div className="text-blue-900 font-semibold mb-3">Add City</div>
            <div className="space-y-3">
              <input value={cityForm.name} onChange={(e) => setCityForm((s) => ({ ...s, name: e.target.value }))} placeholder="City name" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <input value={cityForm.region} onChange={(e) => setCityForm((s) => ({ ...s, region: e.target.value }))} placeholder="Region" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <input value={cityForm.country} onChange={(e) => setCityForm((s) => ({ ...s, country: e.target.value }))} placeholder="Country" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <button onClick={addCity} className="bg-blue-600 text-white rounded-lg px-3 py-2 inline-flex items-center space-x-2"><Plus className="w-4 h-4" /><span>Save City</span></button>
              <div className="pt-3">
                <div className="text-blue-900 font-semibold mb-2">Bulk Import Cities (CSV)</div>
                <input type="file" accept="text/csv" onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  const text = await f.text()
                  const rows = text.split(/\r?\n/).map((r) => r.trim()).filter(Boolean)
                  for (const r of rows) {
                    const [name, region, country] = r.split(',').map((x) => (x || '').trim())
                    if (name) await apiAddCity({ name, region: region || '', country: country || 'UK' })
                  }
                  await loadCities()
                }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                <div className="text-blue-700 text-xs">Format: name,region,country — defaults country to UK</div>
              </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4">
          <div className="text-blue-900 font-semibold mb-3">Add Masjid to City</div>
          <div className="space-y-3">
            <div className="mb-3 p-3 border border-blue-100 rounded-lg">
              <div className="text-blue-900 font-semibold mb-2">Quick Import: Leicester (SalaahTimes)</div>
              <div className="text-blue-700 text-sm mb-2">Imports current listed Fajr jamaat times for Leicester masjids.</div>
              <button
                onClick={async () => {
                  setStatus('Importing Leicester...')
                  try {
                    const res = await importLeicesterFromSalaahTimes()
                    setSelectedCityId(res.cityId)
                    await loadMasjids(res.cityId)
                    setStatus(`Imported ${res.count} masjids for Leicester`)
                  } catch (e: any) {
                    setStatus('Import failed')
                  }
                }}
                className="bg-blue-600 text-white rounded-lg px-3 py-2"
              >
                Import Leicester
              </button>
            </div>
            <div className="mb-3 p-3 border border-blue-100 rounded-lg">
              <div className="text-blue-900 font-semibold mb-2">Import Masjid Times (paste HTML)</div>
              <div className="text-blue-700 text-sm mb-2">Paste HTML from SalaahTimes Leicester page. Choose prayer, then import.</div>
              <div className="grid md:grid-cols-3 gap-3 mb-3">
                <select value={selectedCityId} onChange={(e) => setSelectedCityId(e.target.value)} className="w-full border border-blue-200 rounded-lg px-3 py-2">
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select value={prayerKey} onChange={(e) => setPrayerKey(e.target.value as PrayerKey)} className="w-full border border-blue-200 rounded-lg px-3 py-2">
                  <option value="fajr">Fajr</option>
                  <option value="zuhr">Zuhr</option>
                  <option value="asr">Asr</option>
                  <option value="maghrib">Maghrib</option>
                  <option value="isha">Isha</option>
                  <option value="jummah_1">Jummah 1</option>
                  <option value="jummah_2">Jummah 2</option>
                </select>
                <button
                  onClick={async () => {
                    if (!selectedCityId || !html.trim()) return
                    setStatus('Parsing HTML...')
                    try {
                      const text = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, '\n')
                      const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
                      const items: { name: string; time: string }[] = []
                      for (let i = 0; i < lines.length; i++) {
                        const m = lines[i].match(/\b([01]?\d|2[0-3]):[0-5]\d\b/)
                        if (m) {
                          let name = ''
                          for (let j = i - 1; j >= 0; j--) {
                            if (/\b([01]?\d|2[0-3]):[0-5]\d\b/.test(lines[j])) continue
                            name = lines[j]
                            break
                          }
                          if (name) items.push({ name, time: m[0] })
                        }
                      }
                      const seen = new Set<string>()
                      const unique = items.filter((it) => {
                        const k = it.name.toLowerCase()
                        if (seen.has(k)) return false
                        seen.add(k)
                        return true
                      })
                      const count = await bulkUpsertMasjidTimes(selectedCityId, prayerKey, unique)
                      await loadMasjids(selectedCityId)
                      setStatus(`Imported ${count} ${prayerKey} times`)
                    } catch (e: any) {
                      setStatus('Parse/import failed')
                    }
                  }}
                  className="bg-blue-600 text-white rounded-lg px-3 py-2"
                >
                  Parse & Import
                </button>
              </div>
              <textarea value={html} onChange={(e) => setHtml(e.target.value)} placeholder="Paste HTML content here" className="w-full border border-blue-200 rounded-lg px-3 py-2 h-40" />
            </div>
            <div className="mb-3 p-3 border border-blue-100 rounded-lg">
              <div className="text-blue-900 font-semibold mb-2">Auto Import via Proxy (Leicester)</div>
              <div className="text-blue-700 text-sm mb-2">Fetches times from SalaahTimes using a CORS-safe proxy. Choose prayer.</div>
              <div className="grid md:grid-cols-3 gap-3 mb-3">
                <select value={selectedCityId} onChange={(e) => setSelectedCityId(e.target.value)} className="w-full border border-blue-200 rounded-lg px-3 py-2">
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select value={prayerKey} onChange={(e) => setPrayerKey(e.target.value as PrayerKey)} className="w-full border border-blue-200 rounded-lg px-3 py-2">
                  <option value="fajr">Fajr</option>
                  <option value="zuhr">Zuhr</option>
                  <option value="asr">Asr</option>
                  <option value="maghrib">Maghrib</option>
                  <option value="isha">Isha</option>
                  <option value="jummah_1">Jummah 1</option>
                  <option value="jummah_2">Jummah 2</option>
                </select>
                <button
                  onClick={async () => {
                    setStatus('Auto importing...')
                    try {
                      const res = await autoImportLeicester(prayerKey)
                      setSelectedCityId(res.cityId)
                      await loadMasjids(res.cityId)
                      setStatus(`Imported ${res.count} ${prayerKey} times`)
                    } catch (e: any) {
                      setStatus('Auto import failed')
                    }
                  }}
                  className="bg-blue-600 text-white rounded-lg px-3 py-2"
                >
                  Auto Import
                </button>
              </div>
            </div>
            <div className="mb-3 p-3 border border-blue-100 rounded-lg">
              <div className="text-blue-900 font-semibold mb-2">Auto Import From URL (UK cities)</div>
              <div className="grid md:grid-cols-2 gap-3 mb-3">
                <input value={importCityName} onChange={(e) => setImportCityName(e.target.value)} placeholder="City name" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                <input value={importRegion} onChange={(e) => setImportRegion(e.target.value)} placeholder="Region" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                <input value={importCountry} onChange={(e) => setImportCountry(e.target.value)} placeholder="Country" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                <input value={importUrl} onChange={(e) => setImportUrl(e.target.value)} placeholder="Source URL" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                <select value={prayerKey} onChange={(e) => setPrayerKey(e.target.value as PrayerKey)} className="w-full border border-blue-200 rounded-lg px-3 py-2">
                  <option value="fajr">Fajr</option>
                  <option value="zuhr">Zuhr</option>
                  <option value="asr">Asr</option>
                  <option value="maghrib">Maghrib</option>
                  <option value="isha">Isha</option>
                  <option value="jummah_1">Jummah 1</option>
                  <option value="jummah_2">Jummah 2</option>
                </select>
                <button
                  onClick={async () => {
                    setStatus('Auto importing from URL...')
                    try {
                      const res = await autoImportFromUrl(importCityName.trim(), importRegion.trim(), importCountry.trim(), importUrl.trim(), prayerKey)
                      setSelectedCityId(res.cityId)
                      await loadMasjids(res.cityId)
                      setStatus(`Imported ${res.count} ${prayerKey} times for ${importCityName}`)
                    } catch (e: any) {
                      setStatus('Auto import from URL failed')
                    }
                  }}
                  className="bg-blue-600 text-white rounded-lg px-3 py-2"
                >
                  Auto Import From URL
                </button>
              </div>
            </div>
            <select value={selectedCityId} onChange={(e) => setSelectedCityId(e.target.value)} className="w-full border border-blue-200 rounded-lg px-3 py-2">
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
              <input value={masjidForm.name || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, name: e.target.value }))} placeholder="Masjid name" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <input value={masjidForm.address || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, address: e.target.value }))} placeholder="Address" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <input value={masjidForm.website || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, website: e.target.value }))} placeholder="Website" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <input value={masjidForm.stream_url || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, stream_url: e.target.value }))} placeholder="Stream URL (optional)" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <input value={masjidForm.timetable_url || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, timetable_url: e.target.value }))} placeholder="Timetable URL (optional)" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <div className="grid md:grid-cols-2 gap-2">
                <input value={masjidForm.receiver_frequency || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, receiver_frequency: e.target.value }))} placeholder="Receiver frequency (MHz)" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                <input value={masjidForm.receiver_tone || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, receiver_tone: e.target.value }))} placeholder="Tone (CTCSS)" className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input value={masjidForm.fajr || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, fajr: e.target.value }))} placeholder="Fajr" className="border border-blue-200 rounded-lg px-3 py-2" />
                <input value={masjidForm.zuhr || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, zuhr: e.target.value }))} placeholder="Zuhr" className="border border-blue-200 rounded-lg px-3 py-2" />
                <input value={masjidForm.asr || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, asr: e.target.value }))} placeholder="Asr" className="border border-blue-200 rounded-lg px-3 py-2" />
                <input value={masjidForm.maghrib || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, maghrib: e.target.value }))} placeholder="Maghrib" className="border border-blue-200 rounded-lg px-3 py-2" />
                <input value={masjidForm.isha || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, isha: e.target.value }))} placeholder="Isha" className="border border-blue-200 rounded-lg px-3 py-2" />
                <input value={masjidForm.jummah_1 || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, jummah_1: e.target.value }))} placeholder="Jummah 1" className="border border-blue-200 rounded-lg px-3 py-2" />
                <input value={masjidForm.jummah_2 || ''} onChange={(e) => setMasjidForm((s) => ({ ...s, jummah_2: e.target.value }))} placeholder="Jummah 2" className="border border-blue-200 rounded-lg px-3 py-2" />
              </div>
              <input type="file" accept="application/pdf,image/*" onChange={(e) => setMasjidForm((s) => ({ ...s, file: e.target.files?.[0] || null }))} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
              <div className="grid md:grid-cols-2 gap-2">
                <div>
                  <div className="text-blue-900 text-sm font-semibold mb-1">Fajr PDF</div>
                  <input type="file" accept="application/pdf" onChange={async (e) => { const f = e.target.files?.[0]; if (f && selectedCityId) { const url = await uploadTimetableForPrayer(selectedCityId, editingMasjidId || String(Date.now()), 'fajr', f); setMasjidForm((s) => ({ ...s, pdf_urls: { ...(s.pdf_urls||{}), fajr: url } })) } }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <div className="text-blue-900 text-sm font-semibold mb-1">Zuhr PDF</div>
                  <input type="file" accept="application/pdf" onChange={async (e) => { const f = e.target.files?.[0]; if (f && selectedCityId) { const url = await uploadTimetableForPrayer(selectedCityId, editingMasjidId || String(Date.now()), 'zuhr', f); setMasjidForm((s) => ({ ...s, pdf_urls: { ...(s.pdf_urls||{}), zuhr: url } })) } }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <div className="text-blue-900 text-sm font-semibold mb-1">Asr PDF</div>
                  <input type="file" accept="application/pdf" onChange={async (e) => { const f = e.target.files?.[0]; if (f && selectedCityId) { const url = await uploadTimetableForPrayer(selectedCityId, editingMasjidId || String(Date.now()), 'asr', f); setMasjidForm((s) => ({ ...s, pdf_urls: { ...(s.pdf_urls||{}), asr: url } })) } }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <div className="text-blue-900 text-sm font-semibold mb-1">Maghrib PDF</div>
                  <input type="file" accept="application/pdf" onChange={async (e) => { const f = e.target.files?.[0]; if (f && selectedCityId) { const url = await uploadTimetableForPrayer(selectedCityId, editingMasjidId || String(Date.now()), 'maghrib', f); setMasjidForm((s) => ({ ...s, pdf_urls: { ...(s.pdf_urls||{}), maghrib: url } })) } }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <div className="text-blue-900 text-sm font-semibold mb-1">Isha PDF</div>
                  <input type="file" accept="application/pdf" onChange={async (e) => { const f = e.target.files?.[0]; if (f && selectedCityId) { const url = await uploadTimetableForPrayer(selectedCityId, editingMasjidId || String(Date.now()), 'isha', f); setMasjidForm((s) => ({ ...s, pdf_urls: { ...(s.pdf_urls||{}), isha: url } })) } }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <div className="text-blue-900 text-sm font-semibold mb-1">Jummah 1 PDF</div>
                  <input type="file" accept="application/pdf" onChange={async (e) => { const f = e.target.files?.[0]; if (f && selectedCityId) { const url = await uploadTimetableForPrayer(selectedCityId, editingMasjidId || String(Date.now()), 'jummah_1', f); setMasjidForm((s) => ({ ...s, pdf_urls: { ...(s.pdf_urls||{}), jummah_1: url } })) } }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                </div>
                <div>
                  <div className="text-blue-900 text-sm font-semibold mb-1">Jummah 2 PDF</div>
                  <input type="file" accept="application/pdf" onChange={async (e) => { const f = e.target.files?.[0]; if (f && selectedCityId) { const url = await uploadTimetableForPrayer(selectedCityId, editingMasjidId || String(Date.now()), 'jummah_2', f); setMasjidForm((s) => ({ ...s, pdf_urls: { ...(s.pdf_urls||{}), jummah_2: url } })) } }} className="w-full border border-blue-200 rounded-lg px-3 py-2" />
                </div>
              </div>
              <button onClick={addOrUpdateMasjid} className="bg-blue-600 text-white rounded-lg px-3 py-2 inline-flex items-center space-x-2">
                {editingMasjidId ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{editingMasjidId ? 'Save Changes' : 'Add Masjid'}</span>
              </button>
              {status && <div className="text-blue-700 text-sm">{status}</div>}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 mt-6">
          <div className="text-blue-900 font-semibold mb-3">Existing Masjids</div>
          <div className="space-y-3">
            {masjids.map((m) => (
              <div key={m.id} className="flex items-center justify-between border border-blue-100 rounded-lg p-3">
                <div>
                  <div className="text-blue-900 font-semibold">{m.name}</div>
                  <div className="text-blue-700 text-sm">{m.address}</div>
                </div>
                <div className="flex items-center space-x-2">
                  <button onClick={async () => { if (!selectedCityId) return; const u = window.prompt('Enter timetable URL', m.timetable_url || ''); if (!u) return; setStatus('Fetching times...'); try { await fetchAndUpsertMasjidTimes(selectedCityId, m.id, u); await loadMasjids(selectedCityId); setStatus('Times updated'); } catch { setStatus('Fetch failed') } }} className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 inline-flex items-center space-x-2"><span>Fetch Times</span></button>
                  <button onClick={() => startEditMasjid(m)} className="bg-white text-blue-700 border border-blue-200 rounded-lg px-3 py-2 inline-flex items-center space-x-2"><Edit3 className="w-4 h-4" /><span>Edit</span></button>
                  <button onClick={() => deleteMasjid(m)} className="bg-red-600 text-white rounded-lg px-3 py-2 inline-flex items-center space-x-2"><Trash2 className="w-4 h-4" /><span>Delete</span></button>
                </div>
              </div>
            ))}
            {masjids.length === 0 && (
              <div className="text-blue-700">No masjids yet for this city</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
