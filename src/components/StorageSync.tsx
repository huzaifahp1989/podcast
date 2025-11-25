import { useEffect, useRef } from 'react'

export default function StorageSync() {
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  useEffect(() => {
    let done = false
    let cancelled = false
    let timer: number | undefined
    let onMessage: (e: MessageEvent) => void = () => {}
    const otherPort = window.location.port === '4173' ? '5173' : '4173'
    const origin = `http://localhost:${otherPort}`
    const start = async () => {
      try {
        await fetch(origin, { mode: 'no-cors' })
      } catch {
        return
      }
      if (cancelled) return
      const frame = document.createElement('iframe')
      frame.style.display = 'none'
      frame.src = `${origin}/bridge`
      frameRef.current = frame
      onMessage = (e: MessageEvent) => {
        if (e.origin !== origin) return
        const msg = e.data
        if (!msg || typeof msg !== 'object') return
        if (msg.type === 'uploads' && msg.payload && !done) {
          done = true
          try { localStorage.setItem('uploads', JSON.stringify(msg.payload.uploads || [])) } catch {}
          try { localStorage.setItem('custom_speakers', JSON.stringify(msg.payload.speakers || [])) } catch {}
          try { localStorage.setItem('favorite_uploads', JSON.stringify(msg.payload.favorites || [])) } catch {}
          try { localStorage.setItem('playlist_uploads', JSON.stringify(msg.payload.playlist || [])) } catch {}
          try { window.dispatchEvent(new StorageEvent('storage', { key: 'uploads', newValue: JSON.stringify(msg.payload.uploads || []) })) } catch {}
          try { window.dispatchEvent(new StorageEvent('storage', { key: 'favorite_uploads', newValue: JSON.stringify(msg.payload.favorites || []) })) } catch {}
          try { window.dispatchEvent(new StorageEvent('storage', { key: 'playlist_uploads', newValue: JSON.stringify(msg.payload.playlist || []) })) } catch {}
          if (frame.parentElement) frame.parentElement.removeChild(frame)
          window.removeEventListener('message', onMessage)
        }
      }
      window.addEventListener('message', onMessage)
      document.body.appendChild(frame)
      timer = window.setTimeout(() => {
        try { frame.contentWindow?.postMessage({ type: 'request_uploads' }, origin) } catch {}
      }, 300)
    }
    start()
    return () => {
      cancelled = true
      if (typeof timer === 'number') clearTimeout(timer)
      window.removeEventListener('message', onMessage)
      const f = frameRef.current
      if (f && f.parentElement) f.parentElement.removeChild(f)
    }
  }, [])
  return null
}
