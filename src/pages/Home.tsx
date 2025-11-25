import { useEffect, useMemo, useState } from 'react'
import Navigation from '../components/Navigation'
import Footer from '../components/Footer'
import { Link } from 'react-router-dom'
import { listUploads } from '@/lib/dataApi'

type ChannelVideo = { id: string; title: string; author: string; url: string; thumbnail: string; published: string }

export default function Home() {
  const [channelVideos, setChannelVideos] = useState<ChannelVideo[]>([])
  const [podcasts, setPodcasts] = useState<any[]>([])
  const settings = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('imc_settings') || '{}') } catch { return {} }
  }, []) as { channelId?: string; liveEmbedUrl?: string }
  const [featuredId, setFeaturedId] = useState<string>('')
  const [featuredTitle, setFeaturedTitle] = useState<string>('')
  const [featuredAuthor, setFeaturedAuthor] = useState<string>('')

  useEffect(() => {
    const run = async () => {
      const list = await listUploads()
      setPodcasts(list.filter((u: any) => (u.category || '').trim() === 'Podcast' && u.type === 'audio'))
    }
    run()
  }, [])

  useEffect(() => {
    const rawInput = (settings.channelId || '').trim()
    const fallbackUrl = 'https://www.youtube.com/@IslamMediaCentral/videos'
    const load = async () => {
      try {
        let id = rawInput
        if (!id) id = fallbackUrl
        if (!/^UC[A-Za-z0-9_-]+$/.test(id)) {
          const candidates: string[] = []
          if (id.startsWith('http')) {
            candidates.push(id)
            try {
              const u = new URL(id)
              const m = u.pathname.match(/@([^/]+)/)
              const name = m ? m[1] : ''
              if (name) {
                candidates.push(`https://www.youtube.com/@${name}`)
                candidates.push(`https://www.youtube.com/@${name}/videos`)
              }
            } catch {}
          }
          else {
            const name = id.replace(/^@/, '')
            candidates.push(`https://www.youtube.com/@${name}`)
            candidates.push(`https://www.youtube.com/@${name}/videos`)
            candidates.push(`https://www.youtube.com/c/${name}`)
            candidates.push(`https://www.youtube.com/channel/${name}`)
          }
          let resolved = ''
          for (const url of candidates) {
            try {
              const pageRes = await fetch(`https://r.jina.ai/${url}`)
              if (pageRes.ok) {
                const html = await pageRes.text()
                const m1 = html.match(/\"channelId\"\s*:\s*\"(UC[^"]+)\"/i)
                const m2 = html.match(/\/channel\/(UC[A-Za-z0-9_-]+)/i)
                resolved = (m1?.[1] || m2?.[1] || '').trim()
                if (resolved) break
              }
            } catch {}
          }
          id = resolved || (() => {
            const m = String(fallbackUrl).match(/@([^/]+)/)
            const name = m ? m[1] : 'IslamMediaCentral'
            return name
          })()
        }

        const rssUrl = /^UC[A-Za-z0-9_-]+$/.test(id)
          ? `https://r.jina.ai/https://www.youtube.com/feeds/videos.xml?channel_id=${id}`
          : `https://r.jina.ai/https://www.youtube.com/feeds/videos.xml?channel_id=${id}`
        let items: ChannelVideo[] = []
        try {
          const res = await fetch(rssUrl)
          if (res.ok) {
            const text = await res.text()
            const entries = Array.from(text.matchAll(/<entry>[\s\S]*?<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<title>([^<]+)<\/title>[\s\S]*?<author>[\s\S]*?<name>([^<]+)<\/name>[\s\S]*?<published>([^<]+)<\/published>[\s\S]*?<\/entry>/g))
            for (const m of entries.slice(0, 12)) {
              const vid = m[1]
              const title = m[2]
              const author = m[3]
              const published = m[4]
              const thumbnail = `https://img.youtube.com/vi/${vid}/hqdefault.jpg`
              items.push({ id: vid, title, author, url: `https://www.youtube.com/watch?v=${vid}`, thumbnail, published })
            }
          }
        } catch {}

        if (items.length === 0) {
          const handle = (() => {
            if (/^UC[A-Za-z0-9_-]+$/.test(id)) return ''
            if (id.startsWith('http')) { try { const u = new URL(id); const m = u.pathname.match(/@([^/]+)/); return m ? m[1] : '' } catch { return '' } }
            return id.replace(/^@/, '')
          })()
          if (handle) {
            try {
              const page = await fetch(`https://r.jina.ai/https://www.youtube.com/@${handle}/videos`)
              if (page.ok) {
                const html = await page.text()
                const vids = Array.from(html.matchAll(/watch\?v=([A-Za-z0-9_-]{6,})/g)).map(m => m[1])
                const unique = Array.from(new Set(vids))
                if (unique.length > 0) {
                  const first = unique[0]
                  items = unique.slice(0, 12).map((vid) => ({ id: vid, title: '', author: '', url: `https://www.youtube.com/watch?v=${vid}`, thumbnail: `https://img.youtube.com/vi/${vid}/hqdefault.jpg`, published: '' }))
                  try {
                    const o = await fetch(`https://r.jina.ai/https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${first}&format=json`)
                    if (o.ok) {
                      const data = await o.json()
                      const t = String(data.title || '').trim()
                      const a = String(data.author_name || '').trim()
                      items[0] = { ...items[0], title: t || 'Latest Video', author: a }
                    }
                  } catch {}
                }
              }
            } catch {}
          }
          if (items.length === 0 && /^UC[A-Za-z0-9_-]+$/.test(id)) {
            try {
              const page = await fetch(`https://r.jina.ai/https://www.youtube.com/channel/${id}`)
              if (page.ok) {
                const html = await page.text()
                const vids = Array.from(html.matchAll(/watch\?v=([A-Za-z0-9_-]{6,})/g)).map(m => m[1])
                if (vids.length > 0) {
                  const first = vids[0]
                  items = [{ id: first, title: 'Latest Video', author: '', url: `https://www.youtube.com/watch?v=${first}`, thumbnail: `https://img.youtube.com/vi/${first}/hqdefault.jpg`, published: '' }]
                }
              }
            } catch {}
          }
        }

        setChannelVideos(items)
        if (items.length > 0) {
          setFeaturedId(items[0].id)
          setFeaturedTitle(items[0].title || 'Latest Video')
          setFeaturedAuthor(items[0].author || '')
        }
      } catch {}
    }
    load()
  }, [settings.channelId])


  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <main className="pt-4 md:pt-8">
        <div className="container mx-auto px-3 sm:px-4 safe-area-x">
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4 sm:gap-6 mb-6">
            <div className="bg-white rounded-2xl shadow overflow-hidden">
              <div className="relative pb-[56.25%] bg-black">
                {featuredId ? (
                  <iframe className="block w-full h-full" loading="lazy" src={`https://www.youtube.com/embed/${featuredId}?playsinline=1`} title={featuredTitle || 'Featured'} allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                ) : (
                  <div className="w-full h-full" />
                )}
              </div>
              <div className="p-3 sm:p-4">
                <div className="text-lg sm:text-xl md:text-2xl font-bold text-emerald-900 mb-2">{featuredTitle || 'Featured Video'}</div>
                <div className="text-emerald-700 text-xs sm:text-sm">{featuredAuthor || ''}</div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="bg-white rounded-2xl shadow p-4">
                <div className="text-base sm:text-lg font-bold text-emerald-900 mb-2">Featured Categories</div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {['Quran Reciters','Nasheed Artists','Islamic Talks','Kids Islamic Stories'].map((c) => (
                    <Link key={c} to={c.includes('Quran')?'/quran':c.includes('Nasheed')?'/nasheeds':c.includes('Talks')?'/speakers':'/video'} className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-full bg-emerald-600 text-white text-xs sm:text-sm whitespace-nowrap">{c}</Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <div className="text-xl sm:text-2xl font-bold text-emerald-900 mb-3 sm:mb-4">Latest Videos</div>
            {channelVideos.length === 0 ? (
              <div className="text-emerald-700">No channel videos yet.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {channelVideos.slice(0, 12).map((v) => (
                  <a key={v.id} href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer" className="bg-white rounded-2xl shadow overflow-hidden">
                    <div className="relative pb-[56.25%]">
                      <img src={v.thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    </div>
                    <div className="p-3">
                      <div className="font-semibold text-emerald-900 text-sm sm:text-base line-clamp-2">{v.title}</div>
                      <div className="text-emerald-700 text-xs sm:text-xs mt-1">{v.author}</div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="mb-8">
            <div className="text-xl sm:text-2xl font-bold text-emerald-900 mb-3 sm:mb-4">Latest Podcasts</div>
            {podcasts.length === 0 ? (
              <div className="text-emerald-700">No podcasts yet.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {podcasts.slice(0, 8).map((p) => (
                  <div key={p.id} className="bg-white rounded-2xl shadow p-3 sm:p-4">
                    <div className="font-semibold text-emerald-900 text-sm sm:text-base line-clamp-2 mb-2">{p.title}</div>
                    {(() => { const src = (p as any).audioUrl || ''; return <audio controls src={src} className="w-full" /> })()}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
