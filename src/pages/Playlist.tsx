import { useEffect, useMemo, useState } from 'react'
import Navigation from '../components/Navigation'
import Footer from '../components/Footer'
import PodcastPlayer, { type PodcastPlayerProps } from '../components/PodcastPlayer'
import { listUploads, type UploadItem } from '@/lib/dataApi'

export default function Playlist() {
  const [uploads, setUploads] = useState<UploadItem[]>([])
  const [playlistIds, setPlaylistIds] = useState<number[]>([])
  const [currentIndex, setCurrentIndex] = useState<number>(-1)
  const [currentEpisode, setCurrentEpisode] = useState<PodcastPlayerProps['episode'] | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  useEffect(() => {
    const run = async () => {
      const list = await listUploads()
      setUploads(Array.isArray(list) ? list : [])
    }
    run()
    try {
      const pl = JSON.parse(localStorage.getItem('playlist_uploads') || '[]')
      setPlaylistIds(Array.isArray(pl) ? pl : [])
    } catch {}
    const handler = (e: StorageEvent) => {
      if (e.key === 'playlist_uploads') {
        try {
          const ids = JSON.parse(localStorage.getItem('playlist_uploads') || '[]')
          setPlaylistIds(Array.isArray(ids) ? ids : [])
        } catch {}
      }
      if (e.key === 'uploads') {
        ;(async () => { const list = await listUploads(); setUploads(Array.isArray(list) ? list : []) })()
      }
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  const audioItems = useMemo(() => {
    const map = new Map<number, UploadItem>(uploads.map(u => [u.id, u]))
    return playlistIds
      .map(id => map.get(id))
      .filter((u): u is UploadItem => !!u && u.type === 'audio')
  }, [uploads, playlistIds])

  const playAt = (idx: number) => {
    if (idx < 0 || idx >= audioItems.length) { setCurrentIndex(-1); setCurrentEpisode(null); setIsPlaying(false); return }
    const u = audioItems[idx]
    const sessionUrl = (() => { try { return sessionStorage.getItem('upload_audio_' + u.id) || '' } catch { return '' } })()
    const src = (u as any).audioUrl || sessionUrl || ''
    const ep = {
      id: u.id,
      title: u.title,
      guest: u.speaker || u.channelName || 'Audio',
      duration: '—',
      image: u.thumbnailUrl || ('https://picsum.photos/seed/audio-' + u.id + '/800/450'),
      audioUrl: src,
    }
    setCurrentIndex(idx)
    setCurrentEpisode(ep)
    setIsPlaying(true)
  }

  const removeFromPlaylist = (id: number) => {
    setPlaylistIds(prev => {
      const next = prev.filter(x => x !== id)
      try { localStorage.setItem('playlist_uploads', JSON.stringify(next)) } catch {}
      return next
    })
  }

  const moveUp = (idx: number) => {
    setPlaylistIds(prev => {
      if (idx <= 0 || idx >= prev.length) return prev
      const next = prev.slice()
      ;[next[idx-1], next[idx]] = [next[idx], next[idx-1]]
      try { localStorage.setItem('playlist_uploads', JSON.stringify(next)) } catch {}
      return next
    })
  }

  const moveDown = (idx: number) => {
    setPlaylistIds(prev => {
      if (idx < 0 || idx >= prev.length-1) return prev
      const next = prev.slice()
      ;[next[idx+1], next[idx]] = [next[idx], next[idx+1]]
      try { localStorage.setItem('playlist_uploads', JSON.stringify(next)) } catch {}
      return next
    })
  }

  const addAllCategory = (cat: 'Quran' | 'Nasheed' | 'Talks') => {
    setPlaylistIds(prev => {
      const ids = uploads.filter(u => u.type === 'audio' && (u.category || '') === cat).map(u => u.id)
      const next = Array.from(new Set([...prev, ...ids]))
      try { localStorage.setItem('playlist_uploads', JSON.stringify(next)) } catch {}
      return next
    })
  }

  const clearPlaylist = () => {
    setPlaylistIds([])
    try { localStorage.setItem('playlist_uploads', JSON.stringify([])) } catch {}
    setCurrentIndex(-1)
    setCurrentEpisode(null)
    setIsPlaying(false)
  }

  const addSpeakerAll = (name: string) => {
    setPlaylistIds(prev => {
      const ids = uploads.filter(u => u.type === 'audio' && (u.speaker || '').toLowerCase() === name.toLowerCase()).map(u => u.id)
      const next = Array.from(new Set([...prev, ...ids]))
      try { localStorage.setItem('playlist_uploads', JSON.stringify(next)) } catch {}
      return next
    })
  }

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <main className="pt-20 pb-28">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-2xl shadow p-6 mb-6">
            <div className="text-2xl font-bold text-emerald-900">My Playlist</div>
            <div className="text-emerald-700">Build and play a continuous audio playlist across Quran, Nasheeds, and Talks.</div>
            <div className="mt-4 flex items-center gap-2">
              <button onClick={() => playAt(0)} className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white">Play All</button>
              <button onClick={clearPlaylist} className="px-4 py-2 rounded bg-red-500 hover:bg-red-600 text-white">Clear</button>
              <button onClick={() => setShuffle(s => !s)} className={`px-4 py-2 rounded ${shuffle ? 'bg-amber-500 text-emerald-900' : 'bg-white text-emerald-700 border border-emerald-200'}"`}>{shuffle ? 'Shuffle: On' : 'Shuffle: Off'}</button>
              <button onClick={() => setRepeat(r => !r)} className={`px-4 py-2 rounded ${repeat ? 'bg-blue-600 text-white' : 'bg-white text-emerald-700 border border-emerald-200'}`}>{repeat ? 'Repeat: On' : 'Repeat: Off'}</button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm text-emerald-700">Quick add:</span>
              <button onClick={() => addAllCategory('Quran')} className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white text-sm">All Quran</button>
              <button onClick={() => addAllCategory('Nasheed')} className="px-3 py-2 rounded bg-amber-500 hover:bg-amber-600 text-emerald-900 text-sm">All Nasheeds</button>
              <button onClick={() => addAllCategory('Talks')} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-sm">All Talks</button>
              <button onClick={() => addSpeakerAll('Shaikh Badr Al Turki')} className="px-3 py-2 rounded bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-sm">Shaikh Badr Al Turki (All)</button>
            </div>
          </div>

          {audioItems.length === 0 ? (
            <div className="bg-white rounded-2xl shadow p-6 text-center">
              <div className="text-xl font-bold text-emerald-900 mb-2">No items in playlist</div>
              <div className="text-emerald-700">Add items from Latest Uploads or Video page cards using "Add to Playlist".</div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {audioItems.map((u, i) => {
                const sessionUrl = (() => { try { return sessionStorage.getItem('upload_audio_' + u.id) || ''; } catch { return ''; } })()
                const src = (u as any).audioUrl || sessionUrl || ''
                return (
                  <div
                    key={u.id}
                    className="bg-white rounded-2xl shadow p-4"
                    draggable
                    onDragStart={() => setDragIndex(i)}
                    onDragOver={(e) => { e.preventDefault() }}
                    onDrop={() => {
                      if (dragIndex === null || dragIndex === i) return
                      setPlaylistIds(prev => {
                        const next = prev.slice()
                        const [moved] = next.splice(dragIndex, 1)
                        next.splice(i, 0, moved)
                        try { localStorage.setItem('playlist_uploads', JSON.stringify(next)) } catch {}
                        return next
                      })
                      setDragIndex(null)
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-emerald-900 line-clamp-2">{u.title}</div>
                      <span className="text-xs text-emerald-700">#{i+1}</span>
                    </div>
                    {u.speaker && <div className="text-emerald-700 text-xs mt-1">{u.speaker}</div>}
                    <audio controls src={src} className="w-full mt-2" />
                    <div className="mt-2 flex items-center gap-2">
                      <button onClick={() => playAt(i)} className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-sm">Play From Here</button>
                      <button onClick={() => removeFromPlaylist(u.id)} className="px-3 py-2 rounded bg-red-500 hover:bg-red-600 text-white text-sm">Remove</button>
                      <button onClick={() => moveUp(i)} className="px-3 py-2 rounded bg-white text-emerald-700 border border-emerald-200 text-sm">Up</button>
                      <button onClick={() => moveDown(i)} className="px-3 py-2 rounded bg-white text-emerald-700 border border-emerald-200 text-sm">Down</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
      {currentEpisode && (
        <PodcastPlayer
          episode={currentEpisode}
          isPlaying={isPlaying}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onClose={() => { setIsPlaying(false); setCurrentEpisode(null); setCurrentIndex(-1); }}
          onEnded={() => {
            if (shuffle) {
              const n = audioItems.length
              if (n <= 1) { playAt(-1); return }
              let next = currentIndex
              for (let tries = 0; tries < 5 && next === currentIndex; tries++) {
                next = Math.floor(Math.random() * n)
              }
              playAt(next)
            } else {
              const next = currentIndex + 1
              if (next >= audioItems.length) {
                if (repeat) playAt(0)
                else playAt(-1)
              } else {
                playAt(next)
              }
            }
          }}
        />
      )}
    </div>
  )
}
