import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { Upload as UploadIcon, Music, Video, User, Tags, Calendar, Link2, Home as HomeIcon, BookOpen, Upload as UploadIcon2, Headphones, Info, Phone } from "lucide-react";
import { upsertUpload } from '@/lib/dataApi'
import { getStorage } from '@/lib/firebase'

const defaultSpeakers = [
  "Molana Suleman Khatani",
  "Shaikh Hasan Ali",
  "Shaikh Sudais",
  "Shaikh Shuraim",
  "Shatri",
  "Shaikh Abdul Wadood Haneef",
  "Shaikh Mahir",
  "Shaikh Ghamdi",
  "Shaikh Budair",
  "Shaikh Yasir bin Al Dossary",
  "Shaikh Bandar Baleelah",
  "Shaikh Juhany",
];

const categories = [
  "Quran",
  "Nasheed",
  "Talks",
  "Reminders",
  "Lecture",
  "Podcast",
  "Spirituality",
  "Community",
  "Youth",
  "Family",
  "Finance",
  "Other",
];

function parseYouTubeId(u: string) {
  try {
    const url = new URL(u);
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.replace("/", "");
    }
    if (url.hostname.includes("youtube.com")) {
      if (url.pathname.includes("/watch")) {
        return url.searchParams.get("v") || "";
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts") {
        return parts[1] || "";
      }
    }
    return "";
  } catch {
    return "";
  }
}

function heuristicCategory(title: string) {
  const t = (title || '').toLowerCase()
  if (/(surah|recitation|qari|quran|tilawah)/i.test(t)) return 'Quran'
  if (/(nasheed|naat|hamd|anashid|nasheeds)/i.test(t)) return 'Nasheeds'
  if (/(lecture|talk|khutbah|sermon|dars)/i.test(t)) return 'Talks'
  return 'Talks'
}

function normalizeTitle(t: string) {
  const s = (t || '').trim()
    .replace(/\s*\[[^\]]*\]\s*/g, '')
    .replace(/\s*\([^)]*\)\s*/g, '')
    .replace(/official\s*video|ai[- ]?generated|hd|4k|full\s*video/gi, '')
    .replace(/[_-]{2,}/g, '-')
    .replace(/\s{2,}/g, ' ')
    .trim()
  if (!s || /^video\s+[A-Za-z0-9_-]+$/i.test(s) || /^untitled$/i.test(s)) return ''
  return s
}

function normalizeReciterName(n: string) {
  const s = (n || '').trim()
  if (!s) return ''
  const hasPrefix = /^(shaikh|sheikh|shk\.)/i.test(s)
  const cleaned = s.replace(/channel|official|tv|media/gi, '').replace(/\s{2,}/g, ' ').trim()
  return hasPrefix ? cleaned : `Shaikh ${cleaned}`
}

export default function Upload() {
  const navigate = useNavigate();
  const [type, setType] = useState<"audio" | "video" | "youtube">("audio");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const [speaker, setSpeaker] = useState<string>("");
  const [allSpeakers, setAllSpeakers] = useState<string[]>(defaultSpeakers);
  const [newSpeaker, setNewSpeaker] = useState<string>("");
  const [tags, setTags] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeId, setYoutubeId] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [featured, setFeatured] = useState(false);
  const [playlistUrl, setPlaylistUrl] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [bulkInput, setBulkInput] = useState("");

  const accept = useMemo(() => (type === "audio" ? "audio/*" : type === "video" ? "video/*" : ""), [type]);

  useEffect(() => {
    try {
      const custom = JSON.parse(localStorage.getItem('custom_speakers') || '[]');
      const merged = Array.isArray(custom) ? Array.from(new Set([...defaultSpeakers, ...custom])) : defaultSpeakers;
      setAllSpeakers(merged);
      setSpeaker(merged[0] || "");
    } catch {
      setSpeaker(defaultSpeakers[0]);
    }
  }, []);

  useEffect(() => {
    if (type === "youtube") {
      const id = parseYouTubeId(youtubeUrl);
      setYoutubeId(id);
      setPreviewUrl(id ? `https://www.youtube.com/embed/${id}` : "");
      setThumbnailUrl(id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "");
      return;
    }
    if (!file) {
      setPreviewUrl("");
      return;
    }
    if (type === "audio") {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        setPreviewUrl(result);
      };
      reader.readAsDataURL(file);
      return;
    }
    // video fallback: object URL
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, type, youtubeUrl]);

  useEffect(() => {
    if (!coverFile) { setCoverPreview(''); return }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (type !== "youtube" && !file) {
      toast.error("Please select a file");
      return;
    }
    if (!title.trim()) {
      toast.error("Please enter a title");
      return;
    }
    if (type === "youtube") {
      if (!youtubeId) {
        toast.error("Please enter a valid YouTube URL");
        return;
      }
    }
    const base = {
      id: Date.now(),
      type,
      title: title.trim(),
      description: description.trim(),
      category,
      speaker,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      createdAt: new Date().toISOString(),
      featured,
      viewers: 0,
    } as any;
    let item =
      type === "youtube"
        ? { ...base, youtubeId, youtubeUrl, thumbnailUrl }
        : { ...base, fileName: file!.name, fileType: file!.type };
    if (type === "youtube" && youtubeId) {
      try {
        const oembedUrl = `https://r.jina.ai/https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${youtubeId}&format=json`;
        const res = await fetch(oembedUrl);
        if (res.ok) {
          const data = await res.json();
          item.title = (data.title || item.title || '').trim();
          const author = (data.author_name || '').trim();
          item.channelName = author || item.channelName;
          item.speaker = author || item.speaker;
        }
      } catch {}
      try {
        const piped = await fetch(`https://r.jina.ai/https://piped.video/api/v1/video/${youtubeId}`)
        if (piped.ok) {
          const info = await piped.json()
          const dur = Number(info.duration) || Number(info.durationSeconds) || 0
          if (dur) (item as any).durationSeconds = dur
        }
      } catch {}
    }
    try {
      if (type !== 'youtube' && file) {
        try {
          const storage = await getStorage()
          if (storage) {
            const importer = new Function('m', 'return import(m)') as (m: string) => Promise<any>
            const { ref, uploadBytes, getDownloadURL } = await importer('firebase/storage')
            const ext = (file.name.split('.').pop() || '').toLowerCase()
            const safeName = file.name.replace(/[^A-Za-z0-9_.-]+/g, '-')
            const path = `uploads/${base.id}/${Date.now()}-${safeName}`
            const storageRef = ref(storage, path)
            await uploadBytes(storageRef, file)
            const url = await getDownloadURL(storageRef)
            if (type === 'audio') {
              item = { ...item, audioUrl: url }
            } else if (type === 'video') {
              item = { ...item, videoUrl: url }
            }
          }
        } catch {}
      }
      if (type === "audio" && previewUrl) {
        try { sessionStorage.setItem('upload_audio_' + base.id, previewUrl); } catch {}
        if (!('audioUrl' in item) && previewUrl.startsWith('data:audio') && previewUrl.length < 4_000_000) {
          item = { ...item, audioUrl: previewUrl };
        }
      }
      if (type === 'video' && previewUrl) {
        try { sessionStorage.setItem('upload_video_' + base.id, previewUrl) } catch {}
      }
      if (type === 'audio' && category === 'Nasheed' && coverFile) {
        try {
          const storage = await getStorage();
          if (storage) {
            const importer = new Function('m', 'return import(m)') as (m: string) => Promise<any>;
            const { ref, uploadBytes, getDownloadURL } = await importer('firebase/storage');
            const safeName = coverFile.name.replace(/[^A-Za-z0-9_.-]+/g, '-');
            const path = `uploads/${base.id}/cover-${Date.now()}-${safeName}`;
            const r = ref(storage, path);
            await uploadBytes(r, coverFile);
            const url = await getDownloadURL(r);
            item = { ...item, coverUrl: url };
          }
        } catch {}
      }
      await upsertUpload(item as any)
      toast.success("Upload saved");
      try {
        const qp = new URLSearchParams({ category });
        navigate(`/?${qp.toString()}`);
      } catch {
        navigate("/");
      }
    } catch {
      toast.error("Failed to save upload");
    }
  };

  const parsePlaylistId = (u: string) => {
    try {
      const url = new URL(u);
      if (url.hostname.includes("youtube.com")) {
        const id = url.searchParams.get("list") || "";
        return id;
      }
      // Accept raw playlist ID
      if (/^[A-Za-z0-9_-]+$/.test(u)) return u;
      return "";
    } catch {
      return "";
    }
  };

  const importPlaylist = async () => {
    const pid = parsePlaylistId(playlistUrl);
    if (!pid) {
      toast.error("Enter a valid YouTube playlist URL or ID");
      return;
    }
    setIsImporting(true);
    const bases = [
      `https://yewtu.be/api/v1/playlists/${pid}`,
      `https://vid.puffyan.us/api/v1/playlists/${pid}`,
      `https://invidious.nerdvpn.de/api/v1/playlists/${pid}`,
      `https://invidious.jing.rocks/api/v1/playlists/${pid}`,
      `https://piped.video/api/v1/playlists/${pid}`,
      `https://piped.video/api/v1/playlist/${pid}`,
    ];
    let data: any = null;
    for (const base of bases) {
      try {
        const res = await fetch(base, { mode: 'cors' });
        if (res.ok) {
          data = await res.json();
          break;
        }
      } catch {}
      try {
        const proxied = `https://r.jina.ai/${base}`;
        const res2 = await fetch(proxied);
        if (res2.ok) {
          const text = await res2.text();
          data = JSON.parse(text);
          break;
        }
      } catch {}
    }
    let videos: any[] = [];
    if (data) {
      if (Array.isArray(data.videos)) videos = data.videos;
      else if (Array.isArray(data.relatedStreams)) videos = data.relatedStreams;
      else if (Array.isArray(data.items)) videos = data.items;
    }
    if (!videos || videos.length === 0) {
      try {
        const ytPage = `https://r.jina.ai/https://www.youtube.com/playlist?list=${pid}`;
        const res3 = await fetch(ytPage);
        const html = await res3.text();
        const ids = Array.from(html.matchAll(/watch\?v=([A-Za-z0-9_-]{6,})/g)).map(m => m[1]);
        if (ids.length > 0) videos = ids.map((id: string) => ({ videoId: id, title: `Video ${id}` }));
      } catch {}
    }
    if (!videos || videos.length === 0) {
      toast.error("Failed to load playlist items (CORS/API)");
      setIsImporting(false);
      return;
    }
    try {
      const toAdd = await Promise.all(videos.map(async (v: any) => {
        const id = v.videoId || v.id || v.url?.split('v=')[1] || "";
        let channelName = v.author || v.uploaderName || v.uploader || v.channel || '';
        let videoTitle = v.title || v.name || "Untitled";
        try {
          const oembedUrl = `https://r.jina.ai/https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`;
          const res = await fetch(oembedUrl);
        if (res.ok) {
          const data = await res.json();
          videoTitle = (data.title || videoTitle || '').trim();
          channelName = (data.author_name || channelName || '').trim();
        }
        } catch {}
        const cat = heuristicCategory(videoTitle)
        const rec = channelName
        return {
          id: Date.now() + Math.floor(Math.random() * 1000000),
          type: "youtube",
          title: videoTitle,
          description: v.description || "",
          category: cat,
          speaker: rec || speaker,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          createdAt: new Date().toISOString(),
          featured,
          viewers: 0,
          youtubeId: id,
          youtubeUrl: id ? `https://www.youtube.com/watch?v=${id}` : "",
          thumbnailUrl: id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "",
          channelName: rec,
        };
      }));
      for (const it of toAdd) { await upsertUpload(it as any) }
      toast.success(`Imported ${toAdd.length} videos from playlist`);
      navigate("/");
    } catch {
      toast.error("Failed to save imported items");
    }
    setIsImporting(false);
  };

  const importBulkIds = async () => {
    const lines = bulkInput.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      toast.error("Enter video IDs or URLs");
      return;
    }
    const items = await Promise.all(lines.map(async (line) => {
      let id = "";
      try {
        const u = new URL(line);
        if (u.hostname.includes('youtu.be')) id = u.pathname.replace('/', '');
        else if (u.hostname.includes('youtube.com')) id = u.searchParams.get('v') || '';
      } catch {
        id = line;
      }
      const cleanId = id.replace(/[^A-Za-z0-9_-]/g, '');
      let title = `Video ${cleanId}`;
      let channelName = '';
      try {
        const oembedUrl = `https://r.jina.ai/https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${cleanId}&format=json`;
        const res = await fetch(oembedUrl);
        if (res.ok) {
          const data = await res.json();
          title = (data.title || title || '').trim();
          channelName = (data.author_name || '').trim();
        }
      } catch {}
      const cat = ((t: string) => {
        const x = t.toLowerCase()
        if (/(surah|recitation|qari|quran|tilawah)/i.test(x)) return 'Quran'
        if (/(nasheed|naat|hamd|anashid|nasheeds)/i.test(x)) return 'Nasheeds'
        return 'Talks'
      })(title)
      const rec = channelName
      return {
        id: Date.now() + Math.floor(Math.random() * 1000000),
        type: "youtube",
        title: title,
        description: "",
        category: cat,
        speaker: rec || speaker,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        createdAt: new Date().toISOString(),
        featured,
        viewers: 0,
        youtubeId: cleanId,
        youtubeUrl: `https://www.youtube.com/watch?v=${cleanId}`,
        thumbnailUrl: `https://img.youtube.com/vi/${cleanId}/hqdefault.jpg`,
        channelName: rec,
      } as any;
    }));
    try {
      for (const it of items) { await upsertUpload(it as any) }
      toast.success(`Imported ${items.length} items`);
      setBulkInput("");
      navigate("/");
    } catch {
      toast.error("Failed to save imported items");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100">
      <div className="bg-white/95 border-b border-emerald-100">
        <div className="container mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Home"><HomeIcon className="w-5 h-5" /></Link>
            <Link to="/haramain" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Haramain"><Video className="w-5 h-5" /></Link>
            <Link to="/quran" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Quran"><BookOpen className="w-5 h-5" /></Link>
            <Link to="/upload" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Upload"><UploadIcon2 className="w-5 h-5" /></Link>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/?#episodes" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Episodes"><Headphones className="w-5 h-5" /></Link>
            <Link to="/?#about" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="About"><Info className="w-5 h-5" /></Link>
            <Link to="/?#contact" className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-full" title="Contact"><Phone className="w-5 h-5" /></Link>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 pt-16 sm:pt-24 pb-12 sm:pb-16">
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl p-4 sm:p-8">
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center">
                <UploadIcon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-emerald-900">Upload Media</h1>
                <p className="text-emerald-700 text-sm sm:text-base">Add audio or video with categories and speakers</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-emerald-800">Type</label>
              <div className="flex flex-wrap items-center gap-2 sm:space-x-3">
                  <button
                    type="button"
                    onClick={() => setType("audio")}
                    className={`px-4 py-2 rounded-full flex items-center space-x-2 ${
                      type === "audio"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    <Music className="w-4 h-4" />
                    <span>Audio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("video")}
                    className={`px-4 py-2 rounded-full flex items-center space-x-2 ${
                      type === "video"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    <Video className="w-4 h-4" />
                    <span>Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("youtube")}
                    className={`px-4 py-2 rounded-full flex items-center space-x-2 ${
                      type === "youtube"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    <Link2 className="w-4 h-4" />
                    <span>YouTube</span>
                  </button>
                </div>
              </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-emerald-800">{category === 'Quran' ? 'Reciter' : 'Speaker'}</label>
              <select
                value={speaker}
                onChange={(e) => setSpeaker(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {allSpeakers.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center mt-2 gap-2">
                <input
                  value={newSpeaker}
                  onChange={(e) => setNewSpeaker(e.target.value)}
                  placeholder={`Add custom ${category === 'Quran' ? 'reciter' : 'speaker'}`}
                  className="flex-1 px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    const name = newSpeaker.trim();
                    if (!name) return;
                    const next = Array.from(new Set([name, ...allSpeakers]));
                    setAllSpeakers(next);
                    setSpeaker(name);
                    setNewSpeaker('');
                    try {
                      const custom = JSON.parse(localStorage.getItem('custom_speakers') || '[]');
                      const merged = Array.isArray(custom) ? Array.from(new Set([name, ...custom])) : [name];
                      localStorage.setItem('custom_speakers', JSON.stringify(merged));
                    } catch {}
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded w-full sm:w-auto"
                >
                  Add
                </button>
              </div>
            </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-emerald-800">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter title"
                className="w-full px-4 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-emerald-800">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter description"
                rows={4}
                className="w-full px-4 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-emerald-800">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-emerald-800">Tags</label>
                <div className="flex items-center">
                  <div className="px-3 text-emerald-700">
                    <Tags className="w-4 h-4" />
                  </div>
                  <input
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="comma,separated,tags"
                    className="w-full px-3 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <input
                id="featured"
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="featured" className="text-sm font-medium text-emerald-800">Mark as Featured</label>
            </div>

            {type !== "youtube" && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-emerald-800">File</label>
                <input
                  type="file"
                  accept={accept}
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="block w-full text-emerald-800"
                />
                {previewUrl && type === "audio" && (
                  <audio controls src={previewUrl} className="w-full" />
                )}
                {previewUrl && type === "video" && (
                  <video controls src={previewUrl} className="w-full rounded-lg" />
                )}
                {type === 'audio' && category === 'Nasheed' && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-emerald-800">Cover Image (optional)</label>
                    <input type="file" accept="image/*" onChange={(e)=>setCoverFile(e.target.files?.[0] || null)} className="block w-full" />
                    {coverPreview && <img src={coverPreview} alt="Cover preview" className="w-full rounded-lg" />}
                  </div>
                )}
              </div>
            )}

            {type === "youtube" && (
              <div className="space-y-3">
                <label className="text-sm font-medium text-emerald-800">YouTube URL</label>
                <div className="flex items-center">
                  <div className="px-3 text-emerald-700">
                    <Link2 className="w-4 h-4" />
                  </div>
                  <input
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-3 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                {youtubeId && (
                  <div className="space-y-3">
                    <iframe
                      className="block w-full aspect-video rounded-lg"
                      loading="lazy"
                      src={previewUrl}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                    {thumbnailUrl && (
                      <img src={thumbnailUrl} alt="YouTube thumbnail" className="w-full rounded-lg" />
                    )}
                  </div>
                )}

                <div className="space-y-2 mt-6">
                  <label className="text-sm font-medium text-emerald-800">YouTube Playlist URL or ID</label>
                  <input
                    value={playlistUrl}
                    onChange={(e) => setPlaylistUrl(e.target.value)}
                    placeholder="https://www.youtube.com/playlist?list=..."
                    className="w-full px-3 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={importPlaylist}
                      disabled={isImporting}
                      className={`bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-full w-full sm:w-auto ${isImporting ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                      {isImporting ? 'Importing...' : 'Import Playlist'}
                    </button>
                  </div>
                </div>

                <div className="space-y-2 mt-6">
                  <label className="text-sm font-medium text-emerald-800">Bulk Import IDs/URLs (one per line)</label>
                  <textarea
                    value={bulkInput}
                    onChange={(e) => setBulkInput(e.target.value)}
                    rows={4}
                    placeholder={`XBqG_DSfJzI\nhttps://www.youtube.com/watch?v=TpT8b8JFZ6E`}
                    className="w-full px-3 py-3 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={importBulkIds}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-full w-full sm:w-auto"
                    >
                      Import IDs/URLs
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3 text-emerald-700">
                <Calendar className="w-4 h-4" />
                <span>{new Date().toLocaleString()}</span>
              </div>
              <button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-full w-full sm:w-auto"
              >
                Save Upload
              </button>
            </div>
          </form>
        </div>
      </div>
      <Toaster position="top-right" />
    </div>
  );
}
