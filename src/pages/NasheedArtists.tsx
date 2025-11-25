import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Home as HomeIcon, Upload as UploadIcon, Headphones, Info, Phone, Music } from 'lucide-react'

export default function NasheedArtists() {
  const navigate = useNavigate()
  const [artists, setArtists] = useState<string[]>([])

  useEffect(() => {
    try {
      const uploads = JSON.parse(localStorage.getItem('uploads') || '[]')
      const list: { category?: string; speaker?: string }[] = Array.isArray(uploads) ? uploads : []
      const names = list.filter(u => u.category === 'Nasheed' && (u.speaker || '').trim()).map(u => String(u.speaker))
      const unique = Array.from(new Set(names)).filter(Boolean)
      setArtists(unique)
    } catch {
      setArtists([])
    }
  }, [])

  const openArtist = (name: string) => {
    const qp = new URLSearchParams({ category: 'Nasheed', speaker: name })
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
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center"><Music className="w-5 h-5 text-white" /></div>
            <h1 className="text-2xl font-bold text-blue-900">Nasheed Artists</h1>
          </div>
          <p className="text-blue-700 mb-6">Browse artists and open Home filtered to their nasheeds.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {artists.map((a) => (
              <button key={a} onClick={() => openArtist(a)} className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm">
                {a}
              </button>
            ))}
            {artists.length === 0 && (
              <div className="text-blue-700">No nasheed artists found. Add uploads first.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
