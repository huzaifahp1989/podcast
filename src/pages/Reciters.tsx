import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Home as HomeIcon, Video, BookOpen, Upload as UploadIcon, Headphones, Info, Phone, Users } from 'lucide-react'

export default function Reciters() {
  const navigate = useNavigate()
  const [reciters, setReciters] = useState<string[]>([])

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
      const fromUploads = list.filter(u => u.category === 'Quran' && (u.speaker || '').trim()).map(u => String(u.speaker))
      const custom = JSON.parse(localStorage.getItem('custom_speakers') || '[]')
      const merged = Array.from(new Set([...(Array.isArray(custom) ? custom : []), ...fromUploads, ...baseReciters])).filter(Boolean)
      setReciters(merged)
    } catch {
      setReciters(['Shaikh Unknown'])
    }
  }, [baseReciters])

  const openReciter = (name: string) => {
    const qp = new URLSearchParams({ category: 'Quran', reciter: name })
    navigate(`/?${qp.toString()}`)
  }

  return (
    <div className="min-h-screen bg-blue-50">
      <div className="bg-white/95 border-b border-emerald-100">
        <div className="container mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Home"><HomeIcon className="w-5 h-5" /></Link>
            <Link to="/haramain" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Haramain"><Video className="w-5 h-5" /></Link>
            <Link to="/quran" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Quran"><BookOpen className="w-5 h-5" /></Link>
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
            <h1 className="text-2xl font-bold text-blue-900">Quran Reciters</h1>
          </div>
          <p className="text-blue-700 mb-6">Browse reciters and open Home filtered to their recitation uploads.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {reciters.map((r) => (
              <button key={r} onClick={() => openReciter(r)} className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm">
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
