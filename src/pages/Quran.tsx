import { useEffect, useMemo, useState } from 'react'
import Navigation from '../components/Navigation'
import LatestUploads from '../components/LatestUploads'
import Footer from '../components/Footer'
import { Users } from 'lucide-react'

export default function Quran() {
  const [reciters, setReciters] = useState<string[]>([])

  const baseReciters = useMemo(() => [
    'Shaikh Sudais',
    'Shaikh Shuraim',
    'Shaikh Abdul Wadood Haneef',
    'Shaikh Mahir',
    'Shaikh Ghamdi',
    'Shaikh Budair',
    'Shaikh Yasir bin Al Dossary',
    'Shaikh Bandar Baleelah',
    'Shaikh Juhany',
    'Shaikh Badr Al Turki',
  ], [])

  const [selectedReciter, setSelectedReciter] = useState<string>('All')

  useEffect(() => {
    try {
      const uploads = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: { category?: string; speaker?: string }[] = Array.isArray(uploads) ? uploads : []
      const fromUploads = list.filter(u => u.category === 'Quran' && (u.speaker || '').trim()).map(u => String(u.speaker))
      const custom = JSON.parse(localStorage.getItem('custom_speakers') || '[]')
      const merged = Array.from(new Set([...(Array.isArray(custom) ? custom : []), ...fromUploads, ...baseReciters])).filter(Boolean)
      setReciters(merged)
    } catch {
      setReciters(['Shaikh Unknown'])
    }
  }, [baseReciters])

  return (
    <div className="min-h-screen bg-emerald-50">
      <Navigation />
      <main className="pt-4 md:pt-8">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-2xl shadow p-6 mb-6">
            <div className="text-2xl font-bold text-emerald-900">Quran</div>
            <div className="text-emerald-700">Browse reciters and their Quran uploads</div>
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2"><div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center"><Users className="w-4 h-4 text-emerald-900" /></div><div className="text-emerald-900 font-semibold">Reciters</div></div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setSelectedReciter('All')} className={`px-3 py-2 rounded-full text-sm ${selectedReciter === 'All' ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 border border-emerald-200'}`}>All</button>
                {reciters.map((r) => (
                  <button key={r} onClick={() => setSelectedReciter(r)} className={`px-3 py-2 rounded-full text-sm ${selectedReciter === r ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 border border-emerald-200'}`}>{r}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <LatestUploads selectedCategory="Quran" selectedReciter={selectedReciter} filterType="audio" />
      </main>
      <Footer />
    </div>
  )
}
