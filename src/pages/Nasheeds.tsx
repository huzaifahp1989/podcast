import { useEffect, useMemo, useRef, useState } from 'react'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'
import { listUploads } from '@/lib/dataApi'
import { Music, Plus, Minus, Search } from 'lucide-react'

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
  thumbnailUrl?: string
  coverUrl?: string
}

type Playlists = Record<string, number[]>

export default function Nasheeds() {
  const [uploads, setUploads] = useState<UploadItem[]>([])
  const [q, setQ] = useState('')
  const [playlists, setPlaylists] = useState<Playlists>({})
  const [newList, setNewList] = useState('')
  const audioRef = useRef<HTMLAudioElement>(null)
  const [currentId, setCurrentId] = useState<number | null>(null)

  useEffect(() => {
    const run = async () => {
      const list = await listUploads()
      const nas = (list as UploadItem[]).filter(u => (u.category || '').trim() === 'Nasheed' && u.type === 'audio')
      setUploads(nas)
    }
    run()
  }, [])

  useEffect(() => {
    try { const raw = localStorage.getItem('nasheed_playlists') || '{}' ; setPlaylists(JSON.parse(raw) || {}) } catch { setPlaylists({}) }
  }, [])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return uploads.filter(u => {
      if (!term) return true
      const t = (u.title || '').toLowerCase()
      const a = (u.speaker || u.channelName || '').toLowerCase()
      return t.includes(term) || a.includes(term)
    })
  }, [uploads, q])

  const savePlaylists = (next: Playlists) => {
    setPlaylists(next)
    try { localStorage.setItem('nasheed_playlists', JSON.stringify(next)) } catch {}
  }

  const toggleInList = (listName: string, id: number) => {
    const cur = playlists[listName] || []
    const nextIds = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]
    const next = { ...playlists, [listName]: nextIds }
    savePlaylists(next)
  }

  const createList = () => {
    const name = newList.trim()
    if (!name) return
    if (playlists[name]) return
    const next = { ...playlists, [name]: [] }
    savePlaylists(next)
    setNewList('')
  }

  const play = (id: number) => {
    setCurrentId(id)
    const sessionUrl = (() => { try { return sessionStorage.getItem('upload_audio_' + id) || '' } catch { return '' } })()
    const src = (uploads.find(u => u.id === id) as any)?.audioUrl || sessionUrl || ''
    if (audioRef.current) {
      audioRef.current.src = src
      audioRef.current.play().catch(() => {})
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <main className="pt-6 md:pt-10">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-2xl shadow p-4 mb-4">
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-emerald-700" />
              <div className="text-xl font-bold text-emerald-900">Nasheeds</div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Search nasheeds or artists" className="flex-1 px-3 py-2 border rounded" />
              <Search className="w-5 h-5 text-emerald-700" />
            </div>
          </div>

          <div className="grid lg:grid-cols-[2fr_1fr] gap-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((u) => {
                  const cover = u.coverUrl || u.thumbnailUrl || ''
                  return (
                    <div key={u.id} className="bg-white rounded-2xl shadow overflow-hidden">
                      <div className="aspect-video bg-black">
                        {cover ? <img src={cover} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full" />}
                      </div>
                      <div className="p-3">
                        <div className="font-semibold text-emerald-900 line-clamp-2">{u.title}</div>
                        {(u.speaker || u.channelName) && <div className="text-emerald-700 text-xs mt-1">{u.speaker || u.channelName}</div>}
                        <div className="mt-3 flex items-center gap-2">
                          <button onClick={()=>play(u.id)} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-sm">Play</button>
                          {Object.keys(playlists).map(name => (
                            <button key={name} onClick={()=>toggleInList(name, u.id)} className={`px-3 py-2 rounded text-sm ${ (playlists[name]||[]).includes(u.id) ? 'bg-blue-600 text-white' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'}`}>{name}</button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-2xl shadow p-4">
                <div className="text-lg font-bold text-emerald-900 mb-2">Playlists</div>
                <div className="flex items-center gap-2 mb-3">
                  <input value={newList} onChange={(e)=>setNewList(e.target.value)} placeholder="New playlist name" className="flex-1 px-3 py-2 border rounded" />
                  <button onClick={createList} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-sm"><Plus className="w-4 h-4 inline"/></button>
                </div>
                <div className="space-y-3">
                  {Object.entries(playlists).map(([name, ids]) => (
                    <div key={name} className="border border-emerald-200 rounded p-3">
                      <div className="flex items-center justify-between">
                        <div className="font-semibold text-emerald-900">{name}</div>
                        <button onClick={()=>{ const next = { ...playlists }; delete next[name]; savePlaylists(next) }} className="px-2 py-1 rounded bg-red-500 hover:bg-red-600 text-white text-xs"><Minus className="w-3 h-3 inline"/></button>
                      </div>
                      <div className="mt-2 text-emerald-700 text-xs">{ids.length} items</div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {ids.map(id => {
                          const u = uploads.find(x => x.id === id)
                          return (
                            <button key={id} onClick={()=>play(id)} className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs hover:bg-emerald-200">{u?.title || ('#'+id)}</button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                  {Object.keys(playlists).length === 0 && <div className="text-emerald-700">No playlists yet.</div>}
                </div>
              </div>
              <div className="bg-white rounded-2xl shadow p-4">
                <div className="text-lg font-bold text-emerald-900 mb-2">Player</div>
                <audio ref={audioRef} controls className="w-full" />
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
