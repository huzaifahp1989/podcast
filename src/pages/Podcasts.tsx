import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Home as HomeIcon, Upload as UploadIcon, Headphones, Info, Phone, Users, Radio, Music, Calendar } from 'lucide-react'

type Person = { name: string; count: number }

export default function Podcasts() {
  const navigate = useNavigate()
  const [reciters, setReciters] = useState<Person[]>([])
  const [speakers, setSpeakers] = useState<Person[]>([])
  const [artists, setArtists] = useState<Person[]>([])

  const baseReciters = useMemo(() => [
    'Shaikh Sudais',
    'Shaikh Shuraim',
    'Shatri',
    'Shaikh Abdul Wadood Haneef',
    'Shaikh Mahir',
    'Shaikh Ghamdi',
    'Shaikh Budair',
    'Shaikh Yasir bin Al Dossary',
    'Shaikh Bandar Baleelah',
    'Shaikh Juhany',
  ], [])

  useEffect(() => {
    try {
      const uploads = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: { category?: string; speaker?: string }[] = Array.isArray(uploads) ? uploads : []
      const recs = list.filter(u => u.category === 'Quran' && (u.speaker || '').trim()).map(u => String(u.speaker))
      const talks = list.filter(u => (u.category === 'Talks' || u.category === 'Reminders') && (u.speaker || '').trim()).map(u => String(u.speaker))
      const nash = list.filter(u => u.category === 'Nasheed' && (u.speaker || '').trim()).map(u => String(u.speaker))
      const custom = JSON.parse(localStorage.getItem('custom_speakers') || '[]')
      const mergedReciters = Array.from(new Set([...(Array.isArray(custom) ? custom : []), ...recs, ...baseReciters])).filter(Boolean)
      const countBy = (names: string[]) => names.reduce<Record<string, number>>((acc, n) => { acc[n] = (acc[n] || 0) + 1; return acc }, {})
      const recCounts = countBy(recs)
      const talkCounts = countBy(talks)
      const nasheedCounts = countBy(nash)
      setReciters(mergedReciters.map(n => ({ name: n, count: recCounts[n] || 0 })))
      setSpeakers(Object.keys(talkCounts).map(n => ({ name: n, count: talkCounts[n] })))
      setArtists(Object.keys(nasheedCounts).map(n => ({ name: n, count: nasheedCounts[n] })))
    } catch {
      setReciters(baseReciters.map(n => ({ name: n, count: 0 })))
      setSpeakers([])
      setArtists([])
    }
  }, [baseReciters])

  const openFilter = (category: string, person: string, kind: 'reciter' | 'speaker') => {
    const qp = new URLSearchParams({ category, [kind]: person })
    navigate(`/?${qp.toString()}`)
  }

  return (
    <div className="min-h-screen bg-blue-50">
      <div className="bg-white/95 border-b border-emerald-100">
        <div className="container mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Home"><HomeIcon className="w-5 h-5" /></Link>
            <Link to="/upload" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Upload"><UploadIcon className="w-5 h-5" /></Link>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/?#episodes" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Episodes"><Headphones className="w-5 h-5" /></Link>
            <Link to="/?#about" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="About"><Info className="w-5 h-5" /></Link>
            <Link to="/?#contact" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Contact"><Phone className="w-5 h-5" /></Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pt-8 md:pt-16 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-2xl shadow p-6 mb-6">
            <div className="text-2xl font-bold text-blue-900 mb-2">Podcasts Directory</div>
            <div className="text-blue-700">Audio streaming. Free. No Ads. Enjoy your favorite content with no interruptions. Listen on popular platforms.</div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="px-3 py-2 bg-emerald-600 text-white rounded-full text-sm" href="#episodes">Open Episodes</a>
              <Link className="px-3 py-2 bg-amber-500 text-emerald-900 rounded-full text-sm" to="/audio">Audio</Link>
              <Link className="px-3 py-2 bg-blue-600 text-white rounded-full text-sm" to="/video">Video</Link>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow p-6">
              <div className="flex items-center gap-2 mb-3"><Users className="w-5 h-5 text-emerald-700" /><div className="text-lg font-bold text-emerald-900">Talks by Speakers</div></div>
              <div className="grid sm:grid-cols-2 gap-2">
                {speakers.map(s => (
                  <button key={s.name} onClick={() => openFilter('Talks', s.name, 'speaker')} className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-sm flex items-center justify-between">
                    <span>{s.name}</span>
                    <span className="bg-white/20 px-2 rounded-full">{s.count}</span>
                  </button>
                ))}
                {speakers.length === 0 && (<div className="text-emerald-700">No speakers yet</div>)}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow p-6">
              <div className="flex items-center gap-2 mb-3"><BookOpenIcon /><div className="text-lg font-bold text-emerald-900">Quran Reciters</div></div>
              <div className="grid sm:grid-cols-2 gap-2">
                {reciters.map(r => (
                  <button key={r.name} onClick={() => openFilter('Quran', r.name, 'reciter')} className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-sm flex items-center justify-between">
                    <span>{r.name}</span>
                    <span className="bg-white/20 px-2 rounded-full">{r.count}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 bg-white rounded-2xl shadow p-6">
            <div className="flex items-center gap-2 mb-3"><Music className="w-5 h-5 text-emerald-700" /><div className="text-lg font-bold text-emerald-900">Nasheeds by Artists</div></div>
            <div className="grid sm:grid-cols-3 gap-2">
              {artists.map(a => (
                <button key={a.name} onClick={() => openFilter('Nasheed', a.name, 'speaker')} className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-emerald-900 rounded-full text-sm flex items-center justify-between">
                  <span>{a.name}</span>
                  <span className="bg-black/10 px-2 rounded-full">{a.count}</span>
                </button>
              ))}
              {artists.length === 0 && (<div className="text-emerald-700">No nasheed artists yet</div>)}
            </div>
          </div>

          <div className="mt-6 bg-white rounded-2xl shadow p-6">
            <div className="flex items-center gap-2 mb-3"><Calendar className="w-5 h-5 text-emerald-700" /><div className="text-lg font-bold text-emerald-900">Browse Episodes</div></div>
            <div className="text-emerald-700 mb-3">Jump to latest episodes and filter by category.</div>
            <div className="flex flex-wrap gap-2">
              <a className="px-3 py-2 bg-emerald-600 text-white rounded-full text-sm" href="/?#episodes">All</a>
              <a className="px-3 py-2 bg-emerald-600 text-white rounded-full text-sm" href="/?category=Talks#episodes">Talks</a>
              <a className="px-3 py-2 bg-blue-600 text-white rounded-full text-sm" href="/?category=Quran#episodes">Quran</a>
              <a className="px-3 py-2 bg-amber-500 text-emerald-900 rounded-full text-sm" href="/?category=Nasheed#episodes">Nasheed</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function BookOpenIcon() {
  return <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center"><Radio className="w-3 h-3" /></div>
}
