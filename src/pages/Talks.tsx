import { useEffect, useState } from 'react'
import Navigation from '../components/Navigation'
import LatestUploads from '../components/LatestUploads'
import Footer from '../components/Footer'
import { Users } from 'lucide-react'

export default function Talks() {
  const [speakers, setSpeakers] = useState<string[]>([])
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>('All')

  useEffect(() => {
    try {
      const uploads = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: { category?: string; speaker?: string }[] = Array.isArray(uploads) ? uploads : []
      const talks = list.filter(u => (u.category === 'Talks' || u.category === 'Reminders') && (u.speaker || '').trim()).map(u => String(u.speaker))
      const unique = Array.from(new Set(talks)).filter(Boolean)
      setSpeakers(unique)
    } catch {
      setSpeakers([])
    }
  }, [])

  return (
    <div className="min-h-screen bg-emerald-50">
      <Navigation />
      <main className="pt-4 md:pt-8">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-2xl shadow p-6 mb-6">
            <div className="text-2xl font-bold text-emerald-900">Talks</div>
            <div className="text-emerald-700">Browse speakers and their talks uploads</div>
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2"><div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center"><Users className="w-4 h-4 text-emerald-900" /></div><div className="text-emerald-900 font-semibold">Speakers</div></div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setSelectedSpeaker('All')} className={`px-3 py-2 rounded-full text-sm ${selectedSpeaker === 'All' ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 border border-emerald-200'}`}>All</button>
                {speakers.map((s) => (
                  <button key={s} onClick={() => setSelectedSpeaker(s)} className={`px-3 py-2 rounded-full text-sm ${selectedSpeaker === s ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 border border-emerald-200'}`}>{s}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <LatestUploads selectedCategory="Talks" selectedSpeaker={selectedSpeaker} filterType="audio" />
      </main>
      <Footer />
    </div>
  )
}
