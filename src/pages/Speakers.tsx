import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Home as HomeIcon, Upload as UploadIcon, Headphones, Info, Phone, Users } from 'lucide-react'

export default function Speakers() {
  const navigate = useNavigate()
  const [speakers, setSpeakers] = useState<string[]>([])

  useEffect(() => {
    try {
      const uploads = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: { category?: string; speaker?: string }[] = Array.isArray(uploads) ? uploads : []
      const talks = list.filter(u => (u.category === 'Talks' || u.category === 'Reminders') && (u.speaker || '').trim()).map(u => String(u.speaker))
      const blacklist = new Set([
        'Shaikh Mahir',
        'Shaikh Sudais',
        'Shaikh Shatri',
        'Shaikh Abdul Wadood Hanif',
      ].map(s => s.toLowerCase()))
      const unique = Array.from(new Set(talks)).filter(Boolean).filter(n => !blacklist.has(n.toLowerCase()))
      setSpeakers(unique)
    } catch {
      setSpeakers([])
    }
  }, [])

  const openSpeaker = (name: string) => {
    const qp = new URLSearchParams({ category: 'Talks', speaker: name })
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

      <div className="container mx-auto px-4 pt-24 pb-16">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center"><Users className="w-5 h-5 text-emerald-900" /></div>
            <h1 className="text-2xl font-bold text-blue-900">Talk Speakers</h1>
          </div>
          <p className="text-blue-700 mb-6">Browse speakers and open Home filtered to their talks.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {speakers.map((s) => (
              <button key={s} onClick={() => openSpeaker(s)} className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm">
                {s}
              </button>
            ))}
            {speakers.length === 0 && (
              <div className="text-blue-700">No speakers found. Add uploads first.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
