import { useEffect } from 'react'

export default function StorageBridge() {
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      const origin = e.origin
      if (!/^http:\/\/localhost:(5173|4173)$/.test(origin)) return
      const msg = e.data
      if (!msg || typeof msg !== 'object') return
      if (msg.type === 'request_uploads') {
        let uploads: any[] = []
        let speakers: string[] = []
        let favorites: number[] = []
        let playlist: number[] = []
        try { uploads = JSON.parse(localStorage.getItem('uploads') || '[]') } catch {}
        try { speakers = JSON.parse(localStorage.getItem('custom_speakers') || '[]') } catch {}
        try { favorites = JSON.parse(localStorage.getItem('favorite_uploads') || '[]') } catch {}
        try { playlist = JSON.parse(localStorage.getItem('playlist_uploads') || '[]') } catch {}
        const payload = { uploads, speakers, favorites, playlist }
        ;(e.source as Window)?.postMessage({ type: 'uploads', payload }, origin)
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [])
  return <div style={{ display: 'none' }} />
}

