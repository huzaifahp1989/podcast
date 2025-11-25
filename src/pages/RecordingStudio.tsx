import { useEffect, useRef, useState } from 'react'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'
import { Mic, Circle, StopCircle, RefreshCw, Download, Upload as UploadIcon, Volume2 } from 'lucide-react'
import { upsertUpload } from '@/lib/dataApi'
import { getStorage } from '@/lib/firebase'

export default function RecordingStudio() {
  const [recording, setRecording] = useState(false)
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null)
  const [chunks, setChunks] = useState<Blob[]>([])
  const [audioUrl, setAudioUrl] = useState<string>('')
  const [level, setLevel] = useState(0)
  const [title, setTitle] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }
  }, [])

  const start = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    streamRef.current = stream
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const source = ctx.createMediaStreamSource(stream)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 2048
    source.connect(analyser)
    analyserRef.current = analyser
    const mr = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' })
    const buf: Blob[] = []
    mr.ondataavailable = (e) => { if (e.data.size > 0) buf.push(e.data) }
    mr.onstop = () => { setChunks(buf); const blob = new Blob(buf, { type: 'audio/webm' }); const url = URL.createObjectURL(blob); setAudioUrl(url) }
    mr.start()
    setMediaRecorder(mr)
    setRecording(true)
    draw()
  }

  const draw = () => {
    const cv = canvasRef.current
    const an = analyserRef.current
    if (!cv || !an) return
    const ctx = cv.getContext('2d')!
    const w = cv.width, h = cv.height
    const data = new Uint8Array(an.frequencyBinCount)
    const loop = () => {
      an.getByteTimeDomainData(data)
      ctx.clearRect(0,0,w,h)
      ctx.strokeStyle = '#059669'
      ctx.lineWidth = 2
      ctx.beginPath()
      let max = 0
      for (let i=0;i<data.length;i++) { const x = (i/data.length)*w; const y = (data[i]/255)*h; max = Math.max(max, Math.abs(data[i]-128)); if (i===0) { ctx.moveTo(x,y) } else { ctx.lineTo(x,y) } }
      ctx.stroke()
      setLevel(Math.min(100, Math.round((max/128)*100)))
      rafRef.current = requestAnimationFrame(loop)
    }
    loop()
  }

  const stop = () => { mediaRecorder?.stop(); setRecording(false); streamRef.current?.getTracks().forEach(t => t.stop()); if (rafRef.current){ cancelAnimationFrame(rafRef.current); rafRef.current=null } }
  const reset = () => { setChunks([]); setAudioUrl(''); setTitle('') }
  const download = () => { if (!chunks.length) return; const blob = new Blob(chunks, { type: 'audio/webm' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (title || 'recording') + '.webm'; a.click() }

  const publish = async () => {
    if (!chunks.length) return
    const blob = new Blob(chunks, { type: 'audio/webm' })
    const id = Date.now()
    let audioPublicUrl = ''
    try {
      const storage = await getStorage()
      if (storage) {
        const importer = new Function('m', 'return import(m)') as (m: string) => Promise<any>
        const { ref, uploadBytes, getDownloadURL } = await importer('firebase/storage')
        const path = `uploads/${id}/${id}.webm`
        const r = ref(storage, path)
        await uploadBytes(r, blob)
        audioPublicUrl = await getDownloadURL(r)
      }
    } catch {}
    const item: any = {
      id,
      type: 'audio',
      title: title || 'Recording',
      description: '',
      category: 'Podcast',
      speaker: '',
      tags: [],
      createdAt: new Date().toISOString(),
      featured: false,
      viewers: 0,
    }
    if (audioPublicUrl) item.audioUrl = audioPublicUrl
    else item.audioUrl = audioUrl
    await upsertUpload(item)
    reset()
    alert('Published to Podcasts')
  }

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <main className="pt-6 md:pt-10">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow p-6">
            <div className="flex items-center gap-2 mb-4">
              <Mic className="w-6 h-6 text-emerald-700" />
              <div className="text-2xl font-bold text-emerald-900">Recording Studio</div>
            </div>
            <div className="mb-3">
              <input value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Title" className="w-full px-3 py-2 border rounded" />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <button onClick={recording?stop:start} className={`px-4 py-2 rounded text-white ${recording?'bg-red-600 hover:bg-red-700':'bg-emerald-600 hover:bg-emerald-700'}`}>{recording?'Stop':'Record'}</button>
                <button onClick={reset} className="px-4 py-2 rounded bg-slate-200 hover:bg-slate-300 text-emerald-900"><RefreshCw className="w-4 h-4 inline mr-1"/>Re-record</button>
                <button onClick={download} className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white"><Download className="w-4 h-4 inline mr-1"/>Download</button>
                <button onClick={publish} className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white"><UploadIcon className="w-4 h-4 inline mr-1"/>Publish</button>
              </div>
              <div className="flex items-center gap-2 text-emerald-700"><Volume2 className="w-4 h-4"/><span>Level: {level}%</span></div>
              <canvas ref={canvasRef} width={600} height={120} className="w-full h-32 bg-emerald-50 rounded" />
              {audioUrl && <audio ref={audioRef} controls src={audioUrl} className="w-full" />}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
