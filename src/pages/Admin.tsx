import { useEffect, useMemo, useState } from 'react'
import { listUploads, updateUpload, deleteUpload, type UploadItem as UploadRecord } from '@/lib/dataApi'
import { Toaster, toast } from 'sonner'

type UploadItem = UploadRecord

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState<boolean>(() => {
    try { return !!localStorage.getItem('admin_token') } catch { return false }
  })
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>('')
  const [uploads, setUploads] = useState<UploadItem[]>([])
  const [filter, setFilter] = useState<'all' | 'audio' | 'video' | 'youtube'>('all')
  const categories = ['Quran', 'Nasheed', 'Talks', 'Reminders', 'Lecture', 'Podcast', 'Spirituality', 'Community', 'Youth', 'Family', 'Finance', 'Other']
  const [importJson, setImportJson] = useState('')
  const [importing, setImporting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [settings, setSettings] = useState<{ channelId?: string; liveEmbedUrl?: string; contactEmail?: string; featuredVideoId?: string }>({})

  const visibleUploads = useMemo(() => {
    return filter === 'all' ? uploads : uploads.filter((u) => u.type === filter)
  }, [uploads, filter])

  const loadUploads = async () => {
    const list = await listUploads()
    setUploads(list)
  }

  useEffect(() => { loadUploads() }, [])

  useEffect(() => {
    try {
      const raw = localStorage.getItem('imc_settings') || '{}'
      const obj = JSON.parse(raw)
      setSettings(obj || {})
    } catch { setSettings({}) }
  }, [])

  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === 'uploads') loadUploads()
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  const login = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const stored = (() => { try { return localStorage.getItem('admin_password') || '' } catch { return '' } })()
    const usingDefault = !stored
    const expected = usingDefault ? 'admin' : stored
    const input = password.trim()
    const ok = usingDefault ? input.toLowerCase() === expected.toLowerCase() : input === expected.trim()
    if (ok) {
      try { localStorage.setItem('admin_token', '1') } catch {}
      setLoggedIn(true)
      setPassword('')
      toast.success('Logged in')
    } else {
      setError('Invalid password')
      toast.error('Invalid password')
    }
  }

  const logout = () => {
    try { localStorage.removeItem('admin_token') } catch {}
    setLoggedIn(false)
    toast.success('Logged out')
  }

  const updateTitle = (id: number, title: string) => {
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, title } : u)))
  }

  const saveItem = async (u: UploadItem) => {
    try {
      await updateUpload(u.id, { title: u.title, channelName: u.channelName, speaker: u.speaker, description: u.description, category: u.category, tags: u.tags, featured: u.featured })
      await loadUploads()
      toast.success('Saved')
    } catch {
      toast.error('Save failed')
    }
  }

  const saveAll = async () => {
    try {
      for (const u of uploads) {
        await updateUpload(u.id, { title: u.title, channelName: u.channelName, speaker: u.speaker, description: u.description, category: u.category, tags: u.tags, featured: u.featured })
      }
      await loadUploads()
      toast.success('All changes saved')
    } catch {
      toast.error('Save all failed')
    }
  }

  const deleteAllVideos = async () => {
    try {
      const vids = uploads.filter((u) => u.type === 'video' || u.type === 'youtube')
      for (const u of vids) { await deleteUpload(u.id) }
      try {
        const raw = localStorage.getItem('uploads') || '[]'
        const list = JSON.parse(raw)
        const next = Array.isArray(list) ? list.filter((u: any) => !(u.type === 'video' || u.type === 'youtube')) : []
        localStorage.setItem('uploads', JSON.stringify(next))
        try { window.dispatchEvent(new StorageEvent('storage', { key: 'uploads', newValue: JSON.stringify(next) })) } catch {}
      } catch {}
      await loadUploads()
      toast.success('All videos removed')
    } catch {
      toast.error('Failed to remove videos')
    }
  }

  const resetCache = async () => {
    try { localStorage.clear() } catch {}
    try { sessionStorage.clear() } catch {}
    try {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    } catch {}
    try {
      const api: any = indexedDB as any
      if (api && typeof api.databases === 'function') {
        const dbs = await api.databases()
        for (const db of dbs || []) { if (db && db.name) indexedDB.deleteDatabase(db.name) }
      }
    } catch {}
    try {
      const regs = await navigator.serviceWorker?.getRegistrations?.()
      regs?.forEach((r) => r.unregister())
    } catch {}
    try { window.dispatchEvent(new StorageEvent('storage', { key: 'uploads', newValue: '[]' })) } catch {}
    await loadUploads()
    toast.success('Cache reset')
  }

  const refreshYouTubeNames = async () => {
    if (refreshing) return
    setRefreshing(true)
    try {
      const targets = uploads.filter((u) => u.type === 'youtube')
      for (const u of targets) {
        let id = u.youtubeId || ''
        if (!id && u.youtubeUrl) {
          try { const url = new URL(u.youtubeUrl); id = url.searchParams.get('v') || '' } catch {}
        }
        if (!id) continue
        try {
          const res = await fetch(`https://r.jina.ai/https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`)
          if (res.ok) {
            const data = await res.json()
            const title = String(data.title || u.title || '').trim()
            const author = String(data.author_name || u.channelName || '').trim()
            await updateUpload(u.id, { title, channelName: author, speaker: author })
          }
        } catch {}
      }
      await loadUploads()
      toast.success('YouTube names refreshed')
    } catch {
      toast.error('Failed to refresh YouTube names')
    }
    setRefreshing(false)
  }

  const importUploadsFromJson = async () => {
    try {
      const obj = JSON.parse(importJson || '[]')
      const list: any[] = Array.isArray(obj) ? obj : []
      localStorage.setItem('uploads', JSON.stringify(list))
      try { window.dispatchEvent(new StorageEvent('storage', { key: 'uploads', newValue: JSON.stringify(list) })) } catch {}
      await loadUploads()
      setImportJson('')
      toast.success('Imported uploads from JSON')
    } catch {
      toast.error('Invalid JSON')
    }
  }

  const importFromOtherOrigin = async () => {
    if (importing) return
    setImporting(true)
    try {
      const currentPort = window.location.port || '4173'
      const otherPort = currentPort === '4173' ? '5173' : '4173'
      const origin = `http://localhost:${otherPort}`
      const frame = document.createElement('iframe')
      frame.style.display = 'none'
      frame.src = `${origin}/bridge`
      const onMessage = (e: MessageEvent) => {
        if (e.origin !== origin) return
        const msg = e.data
        if (!msg || typeof msg !== 'object') return
        if (msg.type === 'uploads') {
          try { localStorage.setItem('uploads', JSON.stringify(msg.payload.uploads || [])) } catch {}
          try { localStorage.setItem('custom_speakers', JSON.stringify(msg.payload.speakers || [])) } catch {}
          try { localStorage.setItem('favorite_uploads', JSON.stringify(msg.payload.favorites || [])) } catch {}
          try { localStorage.setItem('playlist_uploads', JSON.stringify(msg.payload.playlist || [])) } catch {}
          try { window.dispatchEvent(new StorageEvent('storage', { key: 'uploads', newValue: JSON.stringify(msg.payload.uploads || []) })) } catch {}
          try { window.dispatchEvent(new StorageEvent('storage', { key: 'custom_speakers', newValue: JSON.stringify(msg.payload.speakers || []) })) } catch {}
          try { window.dispatchEvent(new StorageEvent('storage', { key: 'favorite_uploads', newValue: JSON.stringify(msg.payload.favorites || []) })) } catch {}
          try { window.dispatchEvent(new StorageEvent('storage', { key: 'playlist_uploads', newValue: JSON.stringify(msg.payload.playlist || []) })) } catch {}
          document.body.removeChild(frame)
          window.removeEventListener('message', onMessage)
          setImporting(false)
          loadUploads()
          toast.success('Imported uploads from other origin')
        }
      }
      window.addEventListener('message', onMessage)
      document.body.appendChild(frame)
      setTimeout(() => { try { frame.contentWindow?.postMessage({ type: 'request_uploads' }, origin) } catch {} }, 300)
    } catch {
      setImporting(false)
      toast.error('Failed to import from other origin')
    }
  }

  return (
    <div className="min-h-screen bg-blue-50">
      <div className="container mx-auto px-4 pt-16 sm:pt-24 pb-12">
        {!loggedIn ? (
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl p-6">
            <h1 className="text-2xl font-bold text-emerald-900 mb-4">Admin Login</h1>
            {error && <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 mb-4">{error}</div>}
            <form onSubmit={login} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-emerald-800">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg">Login</button>
            </form>
            <div className="mt-4 flex items-center justify-between text-sm">
              <div className="text-emerald-600">Default password is <span className="font-semibold">admin</span></div>
              <button
                onClick={() => { try { localStorage.removeItem('admin_password') } catch {} setError(''); }}
                className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
              >
                Reset to default
              </button>
            </div>
          </div>
        ) : (
        <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-emerald-900">Admin Panel</h1>
          <div className="flex items-center gap-2">
            <select
              value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-emerald-200 text-emerald-800"
          >
            <option value="all">All</option>
            <option value="audio">Audio</option>
            <option value="video">Video</option>
            <option value="youtube">YouTube</option>
          </select>
          <button onClick={saveAll} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold">Save All</button>
          <button onClick={refreshYouTubeNames} disabled={refreshing} className={`px-4 py-2 rounded-lg ${refreshing ? 'bg-emerald-200 text-emerald-700' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'} font-bold`}>Refresh YouTube Names</button>
          <button onClick={deleteAllVideos} className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-emerald-900 font-bold">Delete All Videos</button>
          <button onClick={resetCache} className="px-4 py-2 rounded-lg bg-slate-300 hover:bg-slate-400 text-emerald-900 font-bold">Reset Cache</button>
          <button onClick={logout} className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-bold">Logout</button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <div className="text-emerald-900 font-semibold mb-2">Site Settings</div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-emerald-800">YouTube Channel ID</label>
              <input
                value={settings.channelId || ''}
                onChange={(e) => setSettings((s) => ({ ...s, channelId: e.target.value }))}
                placeholder="UCxxxxxxxxxxxxxxxx"
                className="w-full px-3 py-2 rounded-lg border border-emerald-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-emerald-800">Live Stream Embed URL</label>
              <input
                value={settings.liveEmbedUrl || ''}
                onChange={(e) => setSettings((s) => ({ ...s, liveEmbedUrl: e.target.value }))}
                placeholder="https://www.youtube.com/embed/VIDEO_ID"
                className="w-full px-3 py-2 rounded-lg border border-emerald-200"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-emerald-800">Featured Video ID</label>
              <input
                value={settings.featuredVideoId || ''}
                onChange={(e) => setSettings((s) => ({ ...s, featuredVideoId: e.target.value }))}
                placeholder="YouTube video ID (e.g., dQw4w9WgXcQ)"
                className="w-full px-3 py-2 rounded-lg border border-emerald-200"
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-emerald-800">Contact Email</label>
              <input
                value={settings.contactEmail || ''}
                onChange={(e) => setSettings((s) => ({ ...s, contactEmail: e.target.value }))}
                placeholder="email@example.com"
                className="w-full px-3 py-2 rounded-lg border border-emerald-200"
              />
            </div>
          </div>
          <div className="mt-3">
            <button
              onClick={() => { try { localStorage.setItem('imc_settings', JSON.stringify(settings)); toast.success('Settings saved') } catch { toast.error('Failed to save settings') } }}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
            >Save Settings</button>
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <div className="text-emerald-900 font-semibold mb-2">Import Uploads</div>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <textarea value={importJson} onChange={(e) => setImportJson(e.target.value)} rows={4} placeholder="Paste uploads JSON here" className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              <div className="mt-2">
                <button onClick={importUploadsFromJson} className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm">Import JSON</button>
              </div>
            </div>
            <div className="flex items-end">
              <button onClick={importFromOtherOrigin} disabled={importing} className={`px-3 py-2 rounded-lg ${importing ? 'bg-emerald-200 text-emerald-700' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'} text-sm`}>{importing ? 'Importing...' : 'Import from other origin'}</button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow p-4">
          {visibleUploads.length === 0 ? (
            <div className="text-emerald-700">No uploads</div>
          ) : (
            <div className="space-y-4">
              {visibleUploads.map((u) => (
                <div key={u.id} className="border border-emerald-100 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-emerald-700">#{u.id}</div>
                    <span className="px-2 py-1 rounded-full text-xs bg-emerald-100 text-emerald-800">{u.type}</span>
                  </div>
                  <div className="mt-2 grid gap-3 md:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-emerald-800">Title</label>
                      <input
                        value={u.title}
                        onChange={(e) => updateTitle(u.id, e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-emerald-800">Channel/Speaker</label>
                      <input
                        value={u.channelName || u.speaker || ''}
                        onChange={(e) => {
                          const v = e.target.value
                          setUploads((prev) => prev.map((x) => x.id === u.id ? { ...x, channelName: v, speaker: v } : x))
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <div className="mt-2 grid gap-3 md:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-emerald-800">Description</label>
                      <textarea
                        value={u.description || ''}
                        onChange={(e) => setUploads((prev) => prev.map((x) => x.id === u.id ? { ...x, description: e.target.value } : x))}
                        rows={3}
                        className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-emerald-800">Category</label>
                      <select
                        value={u.category || ''}
                        onChange={(e) => setUploads((prev) => prev.map((x) => x.id === u.id ? { ...x, category: e.target.value } : x))}
                        className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="">None</option>
                        {categories.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-2 grid gap-3 md:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-emerald-800">Tags (comma-separated)</label>
                      <input
                        value={(u.tags || []).join(', ')}
                        onChange={(e) => {
                          const v = e.target.value
                          const tags = v.split(',').map((t) => t.trim()).filter(Boolean)
                          setUploads((prev) => prev.map((x) => x.id === u.id ? { ...x, tags } : x))
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-emerald-800">Featured</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!!u.featured}
                          onChange={(e) => setUploads((prev) => prev.map((x) => x.id === u.id ? { ...x, featured: e.target.checked } : x))}
                        />
                        <span className="text-emerald-700">Show in Featured</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => saveItem(u)}
                      className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                    >
                      Save
                    </button>
                    <button
                      onClick={async () => { try { await deleteUpload(u.id); await loadUploads(); toast.success('Deleted') } catch { toast.error('Delete failed') } }}
                      className="px-3 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
        )}
      </div>
      <Toaster position="top-right" />
    </div>
  )
}
