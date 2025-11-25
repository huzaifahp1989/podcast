import { useEffect, useMemo, useRef, useState } from 'react'
import { PlayCircle, Eye, Calendar, User, Share2, ThumbsUp, ListPlus } from 'lucide-react'
import { Toaster } from 'sonner'
import Navigation from '../components/Navigation'
import Footer from '../components/Footer'
import { listUploads, updateUpload } from '@/lib/dataApi'

type UploadItem = {
  id: number
  type: 'audio' | 'video' | 'youtube'
  title: string
  description?: string
  category?: string
  speaker?: string
  channelName?: string
  tags?: string[]
  createdAt?: string
  youtubeId?: string
  youtubeUrl?: string
  thumbnailUrl?: string
  fileName?: string
  fileType?: string
  viewers?: number
}

export default function Video() {
  const isSampleItem = (u: UploadItem) => {
    const title = (u.title || '')
    const chan = (u.channelName || '')
    return (
      /^Sample\s+Video\s+\d+$/i.test(title) ||
      chan === 'Demo Channel'
    )
  }
  const [videos, setVideos] = useState<UploadItem[]>([])
  const [activeId, setActiveId] = useState<number | null>(null)
  const [likes, setLikes] = useState<number[]>([])
  const [playlist, setPlaylist] = useState<number[]>([])
  const [audios, setAudios] = useState<UploadItem[]>([])
  const [activeTab, setActiveTab] = useState<'All' | 'Talks' | 'Quran' | 'Nasheeds'>('All')
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>('All')
  const [selectedReciter, setSelectedReciter] = useState<string>('All')
  const [selectedArtist, setSelectedArtist] = useState<string>('All')
  const activeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const run = async () => {
      const list = await listUploads()
      const vids = (list as UploadItem[])
        .filter((u) => u.type === 'video' || u.type === 'youtube')
        .filter((u) => !isSampleItem(u))
      const auds = (list as UploadItem[]).filter((u) => u.type === 'audio')
      setVideos(vids)
      setAudios(auds)
    }
    run()
  }, [])

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const q = (params.get('q') || '').trim().toLowerCase()
      if (q) {
        setActiveTab('All')
      }
    } catch {}
  }, [])

  useEffect(() => {
    const onStorage = async (e: StorageEvent) => {
      if (e.key === 'uploads') {
        const list = await listUploads()
        const vids = (list as UploadItem[]).filter((u) => u.type === 'video' || u.type === 'youtube')
        const auds = (list as UploadItem[]).filter((u) => u.type === 'audio')
        setVideos(vids)
        setAudios(auds)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const fixedRef = useRef<Set<number>>(new Set())
  useEffect(() => {
    const parseId = (v: UploadItem) => {
      if (v.youtubeId) return v.youtubeId
      if (v.youtubeUrl) {
        try { const u = new URL(v.youtubeUrl); return u.searchParams.get('v') || '' } catch { return '' }
      }
      return ''
    }
    const targets = videos.filter(v => v.type === 'youtube' && !fixedRef.current.has(v.id))
    if (targets.length === 0) return
    const run = async () => {
      const updates = await Promise.all(targets.map(async (v) => {
        const id = parseId(v)
        if (!id) return null
        try {
          const url = `https://r.jina.ai/https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`
          const res = await fetch(url)
          if (res.ok) {
            const data = await res.json()
            const title = ((data.title as string) || v.title || '').trim()
            const author = ((data.author_name as string) || v.channelName || '').trim()
            return { id: v.id, title, channelName: author }
          }
        } catch {}
        try {
          const url = `https://noembed.com/embed?url=https://www.youtube.com/watch?v=${id}`
          const res = await fetch(url)
          if (res.ok) {
            const data = await res.json()
            const title = ((data.title as string) || v.title || '').trim()
            const author = ((data.author_name as string) || v.channelName || '').trim()
            return { id: v.id, title, channelName: author }
          }
        } catch {}
        try {
          const res = await fetch(`https://piped.video/api/v1/video/${id}`)
          if (res.ok) {
            const data = await res.json()
            const title = (((data.title as string) || v.title || '')).trim()
            const author = ((data.uploader as string) || v.channelName || '').trim()
            return { id: v.id, title, channelName: author }
          }
        } catch {}
        try {
          const page = await fetch(`https://r.jina.ai/https://www.youtube.com/watch?v=${id}`)
          if (page.ok) {
            const html = await page.text()
            const m1 = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)
            const m2 = html.match(/<title>([^<]+)<\/title>/i)
            const m3 = html.match(/<link\s+itemprop="name"\s+content="([^"]+)"/i)
            const title = ((m1?.[1] || m2?.[1] || v.title || '')).trim()
            const author = (m3?.[1] || v.channelName || '').trim()
            return { id: v.id, title, channelName: author }
          }
        } catch {}
        return null
      }))
      const valid = updates.filter(Boolean) as { id: number, title: string, channelName: string }[]
      if (valid.length === 0) return
      setVideos(prev => prev.map(p => {
        const u = valid.find(x => x.id === p.id)
        return u ? { ...p, title: u.title, channelName: u.channelName } : p
      }))
      for (const u of valid) {
        fixedRef.current.add(u.id)
        try { await updateUpload(u.id, { title: u.title, channelName: u.channelName }) } catch {}
      }
    }
    run()
  }, [videos])

  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem('video_likes') || '[]')
      setLikes(Array.isArray(l) ? l : [])
      const pl = JSON.parse(localStorage.getItem('playlist_uploads') || '[]')
      setPlaylist(Array.isArray(pl) ? pl : [])
    } catch {}
  }, [])

  const normalizeTabCategory = (t: 'All' | 'Talks' | 'Quran' | 'Nasheeds') => {
    if (t === 'Nasheeds') return 'Nasheed'
    return t
  }
  const filteredBase = useMemo(() => {
    const cat = normalizeTabCategory(activeTab)
    const params = new URLSearchParams(window.location.search)
    const q = (params.get('q') || '').trim().toLowerCase()
    return videos.filter(v => {
      if (activeTab !== 'All' && (v.category || '').trim() !== cat) return false
      if (activeTab === 'Talks' && selectedSpeaker !== 'All' && (v.speaker || '').trim() !== selectedSpeaker) return false
      if (activeTab === 'Quran' && selectedReciter !== 'All' && (v.speaker || '').trim() !== selectedReciter) return false
      if (activeTab === 'Nasheeds' && selectedArtist !== 'All') {
        const name = (v.speaker || v.channelName || '').trim()
        if (name !== selectedArtist) return false
      }
      if (q) {
        const t = (v.title || '').toLowerCase()
        const a = (v.channelName || v.speaker || '').toLowerCase()
        if (!t.includes(q) && !a.includes(q)) return false
      }
      return true
    })
  }, [videos, activeTab, selectedSpeaker, selectedReciter, selectedArtist])
  const active = useMemo(() => filteredBase.find(v => v.id === activeId) || null, [filteredBase, activeId])
  const speakers = useMemo(() => {
    const s = Array.from(new Set(videos.filter(v => (v.category || '').trim() === 'Talks').map(v => (v.speaker || '').trim()).filter(Boolean)))
    return ['All', ...s]
  }, [videos])
  const reciters = useMemo(() => {
    const s = Array.from(new Set(videos.filter(v => (v.category || '').trim() === 'Quran').map(v => (v.speaker || '').trim()).filter(Boolean)))
    return ['All', ...s]
  }, [videos])
  const artists = useMemo(() => {
    const s = Array.from(new Set(videos.filter(v => (v.category || '').trim() === 'Nasheed').map(v => (v.speaker || v.channelName || '').trim()).filter(Boolean)))
    return ['All', ...s]
  }, [videos])

  useEffect(() => {
    if (active && activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [active])

  const toggleLike = (id: number) => {
    setLikes(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      try { localStorage.setItem('video_likes', JSON.stringify(next)) } catch {}
      return next
    })
  }

  const addToPlaylist = (id: number) => {
    setPlaylist(prev => {
      if (prev.includes(id)) return prev
      const next = [...prev, id]
      try { localStorage.setItem('playlist_uploads', JSON.stringify(next)) } catch {}
      return next
    })
  }

  const formatDate = (iso?: string) => {
    try { return new Date(iso || '').toLocaleDateString() } catch { return '' }
  }

  const hasThumb = (v: UploadItem) => Boolean((v.thumbnailUrl || '').trim())

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <main className="pt-4 md:pt-8 pb-28">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-2xl shadow p-4 mb-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['All','Talks','Quran','Nasheeds'] as const).map(t => (
                <button key={t} onClick={() => { setActiveTab(t); setSelectedSpeaker('All'); setSelectedReciter('All'); setSelectedArtist('All'); }} className={`px-3 py-2 rounded-full text-sm font-medium ${activeTab===t?'bg-emerald-600 text-white':'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-100'}`}>{t}</button>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow p-4 mb-6">
            <div className="grid sm:grid-cols-3 gap-3 items-center">
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-700">Speakers</span>
                <select value={selectedSpeaker} onChange={(e)=>{ setSelectedSpeaker(e.target.value); if (e.target.value!=='All') setActiveTab('Talks') }} className="flex-1 px-3 py-2 border border-emerald-200 rounded text-sm">
                  {speakers.map(s => (<option key={s} value={s}>{s}</option>))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-700">Quran Reciters</span>
                <select value={selectedReciter} onChange={(e)=>{ setSelectedReciter(e.target.value); if (e.target.value!=='All') setActiveTab('Quran') }} className="flex-1 px-3 py-2 border border-emerald-200 rounded text-sm">
                  {reciters.map(s => (<option key={s} value={s}>{s}</option>))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-emerald-700">Nasheed Artists</span>
                <select value={selectedArtist} onChange={(e)=>{ setSelectedArtist(e.target.value); if (e.target.value!=='All') setActiveTab('Nasheeds') }} className="flex-1 px-3 py-2 border border-emerald-200 rounded text-sm">
                  {artists.map(s => (<option key={s} value={s}>{s}</option>))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {active && (
          <div className="container mx-auto px-4 mb-8" ref={activeRef}>
            <div className="grid lg:grid-cols-[2fr_1fr] gap-6">
              <div className="bg-white rounded-2xl shadow overflow-hidden">
                <div className="aspect-video bg-black flex items-center justify-center">
                  {active.type === 'youtube' ? (
                    (() => {
                      let embed = ''
                      if (active.youtubeId) embed = `https://www.youtube.com/embed/${active.youtubeId}`
                      else if (active.youtubeUrl) {
                        try {
                          const u = new URL(active.youtubeUrl)
                          const id = u.searchParams.get('v') || ''
                          embed = id ? `https://www.youtube.com/embed/${id}` : active.youtubeUrl
                        } catch { embed = active.youtubeUrl }
                      }
                      embed = embed + (embed.includes('?') ? '&' : '?') + 'playsinline=1'
                      return <iframe className="block w-full h-full" loading="lazy" src={embed} allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                    })()
                  ) : (
                    (() => {
                      const sessionUrl = (() => { try { return sessionStorage.getItem('upload_video_' + active.id) || '' } catch { return '' } })()
                      const src = (active as any).videoUrl || sessionUrl || ''
                      return <video controls playsInline className="w-full h-full" src={src} />
                    })()
                  )}
                </div>
                <div className="p-4">
                  <div className="text-xl font-bold text-emerald-900 mb-2">{active.title}</div>
                  <div className="flex items-center justify-between text-emerald-700 text-sm mb-3">
                    <div className="flex items-center gap-3">
                      {active.channelName && (
                        <span className="flex items-center gap-1"><User className="w-4 h-4" /><span>{active.channelName}</span></span>
                      )}
                      <span className="flex items-center gap-1"><Eye className="w-4 h-4" /><span>{active.viewers || 0} views</span></span>
                      <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /><span>{formatDate(active.createdAt)}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => toggleLike(active.id)} className={`px-3 py-2 rounded text-sm ${likes.includes(active.id) ? 'bg-red-500 text-white' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'}`}>
                        <span className="inline-flex items-center gap-1"><ThumbsUp className="w-4 h-4" />Like</span>
                      </button>
                      <button className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
                        <span className="inline-flex items-center gap-1"><Share2 className="w-4 h-4" />Share</span>
                      </button>
                    </div>
                  </div>
                  {active.description && (
                    <div className="text-emerald-800 text-sm">{active.description}</div>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                <div className="mt-6">
                  <div className="text-lg font-bold text-emerald-900 mb-3">Latest Audio</div>
                  {audios.slice(0, 5).map(a => {
                    const sessionUrl = (() => { try { return sessionStorage.getItem('upload_audio_' + a.id) || ''; } catch { return ''; } })();
                    const src = (a as any).audioUrl || sessionUrl || ''
                    return (
                      <div key={a.id} className="bg-white rounded-xl shadow p-3 mb-3">
                        <div className="font-semibold text-emerald-900 line-clamp-2">{a.title}</div>
                        {a.speaker && <div className="text-emerald-700 text-xs mt-1">{a.speaker}</div>}
                        <audio controls src={src} className="w-full mt-2" />
                        <button onClick={() => addToPlaylist(a.id)} className="mt-2 px-3 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white text-sm">Add to Playlist</button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {!active && (
          <div className="container mx-auto px-4">
            {filteredBase.length === 0 ? (
              <div className="bg-white rounded-2xl shadow p-6 text-center">
                <div className="text-xl font-bold text-emerald-900 mb-2">No videos found</div>
                <div className="text-emerald-700">Try another tab or add uploads in the Upload page.</div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredBase.map((v) => (
                  <div key={v.id} className="bg-white rounded-2xl shadow hover:shadow-lg transition overflow-hidden">
                    <button onClick={() => setActiveId(v.id)} className="block w-full">
                      <div className="relative aspect-video">
                        {hasThumb(v) ? (
                          <img src={v.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-black" />
                        )}
                        <div className="absolute inset-0 bg-black/10" />
                        <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">{v.fileType || 'Video'}</div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="p-3 rounded-full bg-white/80 shadow">
                            <PlayCircle className="w-8 h-8 text-emerald-700" />
                          </div>
                        </div>
                      </div>
                    </button>
                    <div className="p-3">
                      <div className="font-semibold text-emerald-900 line-clamp-2">{v.title}</div>
                      <div className="text-emerald-700 text-xs mt-1">{v.channelName || 'Unknown'} • {v.viewers || 0} views • {formatDate(v.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-8">
              <div className="text-lg font-bold text-emerald-900 mb-3">Latest Audio</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {audios.slice(0, 6).map(a => {
                  const sessionUrl = (() => { try { return sessionStorage.getItem('upload_audio_' + a.id) || ''; } catch { return ''; } })();
                  const src = (a as any).audioUrl || sessionUrl || ''
                  return (
                    <div key={a.id} className="bg-white rounded-2xl shadow p-4">
                      <div className="font-semibold text-emerald-900 line-clamp-2">{a.title}</div>
                      {a.speaker && <div className="text-emerald-700 text-xs mt-1">{a.speaker}</div>}
                      <audio controls src={src} className="w-full mt-2" />
                      <button onClick={() => addToPlaylist(a.id)} className="mt-2 px-3 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white text-sm">Add to Playlist</button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
      <Toaster position="top-right" />
    </div>
  )
}
