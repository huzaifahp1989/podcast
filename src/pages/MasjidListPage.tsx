import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { listMasjids, type Masjid } from '@/lib/dataApi'
import { Search, Building2, RefreshCw } from 'lucide-react'
import useEmblaCarousel from 'embla-carousel-react'
import Autoplay from 'embla-carousel-autoplay'

export default function MasjidListPage() {
  const { cityId } = useParams()
  const location = useLocation()
  const cityName = (location.state as any)?.cityName || ''
  const [masjids, setMasjids] = useState<Masjid[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const [emblaRef] = useEmblaCarousel({ loop: true }, [Autoplay({ delay: 5000 })])

  const fetchMasjids = async () => {
    if (!cityId) return
    setLoading(true)
    setError(null)
    try {
      const list = await listMasjids(cityId)
      setMasjids(list as Masjid[])
    } catch (e: any) {
      setError('Failed to load masjids')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMasjids()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityId])

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim()
    const f = q
      ? masjids.filter((m) =>
          (m.name || '').toLowerCase().includes(q) || (m.address || '').toLowerCase().includes(q)
        )
      : masjids
    return [...f].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  }, [masjids, query])

  const openTimetable = (m: Masjid) => {
    if (!cityId) return
    navigate(`/cities/${cityId}/masjids/${m.id}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-blue-50">
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 text-white">
        <div className="container mx-auto px-4 pt-24 pb-12">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shadow">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">{cityName || 'Masjids'}</h1>
                <p className="text-white/90">Browse masjids and their timetables</p>
              </div>
            </div>
            <button
              onClick={fetchMasjids}
              className="inline-flex items-center space-x-2 bg-white/10 text-white rounded-lg px-3 py-2 border border-white/30 hover:bg-white/20"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 pb-16">

        <div className="mb-6">
          <div className="relative">
            <Search className="w-5 h-5 text-blue-600 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or address"
              className="w-full pl-12 pr-4 py-3 bg-white border border-blue-200 rounded-full shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          <div className="mt-4" ref={emblaRef}>
            <div className="overflow-hidden">
              <div className="flex">
                <div className="flex-[0_0_100%] min-w-0 px-1">
                  <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-4">
                    <div className="text-blue-900 font-semibold">Will be adding more Cities and masjids</div>
                    <div className="text-blue-700 text-sm">Stay tuned as we expand coverage</div>
                  </div>
                </div>
                <div className="flex-[0_0_100%] min-w-0 px-1">
                  <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-4">
                    <div className="text-blue-900 font-semibold">Event updates for each masjid coming soon</div>
                    <div className="text-blue-700 text-sm">Community programs and announcements</div>
                  </div>
                </div>
                <div className="flex-[0_0_100%] min-w-0 px-1">
                  <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-4">
                    <div className="text-blue-900 font-semibold">Hadith: Virtues of the Masjid</div>
                    <div className="text-blue-700 text-sm">Whoever builds a mosque for Allah, Allah will build for him a house in Jannah.</div>
                    <div className="text-blue-600 text-xs">Sahih al-Bukhari & Muslim</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 mb-6">{error}</div>
        )}

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-20 bg-blue-100/60 rounded-xl" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((m) => (
              <div key={m.id} className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5 hover:shadow-lg transition-all hover:translate-y-[-2px]">
                <div className="flex flex-col space-y-3">
                  <div className="text-blue-900 font-semibold text-lg">{m.name}</div>
                  <div className="text-blue-700">{m.address}</div>
                  <div className="flex items-center justify-between">
                    <div className="space-x-3">
                      {m.website && (
                        <a href={m.website} target="_blank" rel="noreferrer" className="text-blue-600 text-sm hover:underline">Visit website</a>
                      )}
                    </div>
                    <button onClick={() => openTimetable(m)} className="bg-blue-600 text-white rounded-lg px-3 py-2 shadow hover:shadow-md">View Timetable</button>
                  </div>
                </div>
              </div>
            ))}
            {filtered.length === 0 ? (
              <div className="col-span-full text-center text-blue-700">No masjids found</div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  )
}
