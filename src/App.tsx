import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import Home from "./pages/Home";
import Upload from "./pages/Upload";
import Haramain from "./pages/Haramain";
import RecordingStudio from "./pages/RecordingStudio";
import Nasheeds from "./pages/Nasheeds";
import Admin from "./pages/Admin";
import Audio from "./pages/Audio";
import Video from "./pages/Video";
import Quran from "./pages/Quran";
import Talks from "./pages/Talks";
import Reciters from "./pages/Reciters";
import Speakers from "./pages/Speakers";
import NasheedArtists from "./pages/NasheedArtists";
import Playlist from "./pages/Playlist";
import Podcasts from "./pages/Podcasts";
import StorageSync from "./components/StorageSync";
import StorageBridge from "./pages/StorageBridge";

export default function App() {
  useEffect(() => {
    try {
      const raw = localStorage.getItem('uploads') || '[]'
      const data = JSON.parse(raw)
      if (!Array.isArray(data)) return
      const badIds = new Set(['OpzfzCtSgl4','Zeopx2DjXWM','pkLj0zAVWzU'])
      const cleaned = data.filter((u: any) => {
        const id = (u?.youtubeId || '')
        const title = (u?.title || '')
        const chan = (u?.channelName || '')
        if (badIds.has(id)) return false
        if (/^Sample\s+Video\s+\d+$/i.test(title)) return false
        if (chan === 'Demo Channel') return false
        return true
      })
      if (cleaned.length > 0 && cleaned.length < data.length) {
        localStorage.setItem('uploads', JSON.stringify(cleaned))
        try { window.dispatchEvent(new StorageEvent('storage', { key: 'uploads', newValue: JSON.stringify(cleaned) })) } catch {}
      }
    } catch {}
  }, [])
  return (
    <Router>
      <StorageSync />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/live-stream" element={<Haramain />} />
        <Route path="/studio" element={<RecordingStudio />} />
        <Route path="/nasheeds" element={<Nasheeds />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/audio" element={<Audio />} />
        <Route path="/quran" element={<Quran />} />
        <Route path="/video" element={<Video />} />
        <Route path="/talks" element={<Talks />} />
        <Route path="/playlist" element={<Playlist />} />
        <Route path="/reciters" element={<Reciters />} />
        <Route path="/speakers" element={<Speakers />} />
        <Route path="/nasheed-artists" element={<NasheedArtists />} />
        <Route path="/podcasts" element={<Podcasts />} />
        <Route path="/bridge" element={<StorageBridge />} />
        <Route path="/other" element={<div className="text-center text-xl">Other Page - Coming Soon</div>} />
      </Routes>
    </Router>
  );
}
