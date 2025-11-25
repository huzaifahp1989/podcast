import { useState, useRef, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  VolumeX, 
  Repeat, 
  Shuffle,
  Heart,
  Share2,
  Download,
  Maximize2,
  X
} from 'lucide-react';

export interface PodcastPlayerProps {
  episode?: {
    id: number;
    title: string;
    guest: string;
    duration: string;
    image: string;
    audioUrl?: string;
    alternates?: string[];
    markers?: number[];
  };
  isPlaying?: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onClose?: () => void;
  onEnded?: () => void;
}

export default function PodcastPlayer({ 
  episode = {
    id: 1,
    title: "The Path of Wisdom in Modern Times",
    guest: "Sheikh Ahmad Al-Hassan",
    duration: "45:30",
    image: "https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=Islamic%20scholar%20teaching%20wisdom%20in%20modern%20setting%2C%20serene%20atmosphere%2C%20traditional%20and%20modern%20elements%2C%20warm%20lighting%2C%20professional%20podcast%20style&image_size=square_hd"
  },
  isPlaying: initialIsPlaying = false,
  onPlay,
  onPause,
  onClose,
  onEnded
}: PodcastPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(initialIsPlaying);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [isRepeating, setIsRepeating] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [abLoopEnabled, setAbLoopEnabled] = useState(false);
  const [sleepMs, setSleepMs] = useState<number>(0);
  const sleepTimerRef = useRef<number | null>(null);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const isLive = episode?.id === 0;
  const initialSrc = isLive ? 'http://a4.asurahosting.com:7820/radio.mp3' : episode?.audioUrl || '';
  const [audioSrc, setAudioSrc] = useState<string>(initialSrc);
  const altQueueRef = useRef<string[]>([]);
  const lastPersistRef = useRef<number>(0);
  const [currentMarkerIndex, setCurrentMarkerIndex] = useState<number>(0);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const togglePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      onPause?.();
    } else {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
      onPlay?.();
    }
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isLive) return;
    if (!progressRef.current || !audioRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const newTime = (clickX / width) * duration;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (newVolume > 0) {
      setIsMuted(false);
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  useEffect(() => {
    setAudioSrc(initialSrc);
    altQueueRef.current = Array.isArray(episode?.alternates) ? ([...(episode?.alternates || [])].filter(Boolean)) : [];
    try {
      const bm = localStorage.getItem('quran_bookmarks_' + initialSrc);
      setBookmarks(bm ? JSON.parse(bm) : []);
    } catch { void 0; }
    setCurrentMarkerIndex(0);
  }, [initialSrc, episode]);

  useEffect(() => {
    if (!audioRef.current) return
    audioRef.current.playbackRate = playbackRate
  }, [playbackRate])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === ' ') { e.preventDefault(); togglePlayPause(); }
      if (e.key === 'ArrowLeft') { if (audioRef.current && !isLive) { audioRef.current.currentTime = Math.max(0, (audioRef.current.currentTime || 0) - 5); } }
      if (e.key === 'ArrowRight') { if (audioRef.current && !isLive) { audioRef.current.currentTime = Math.min((audioRef.current.duration || 0), (audioRef.current.currentTime || 0) + 5); } }
      if (e.key.toLowerCase() === 'm') { toggleMute(); }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isLive])

  useEffect(() => {
    setIsPlaying(initialIsPlaying);
    if (initialIsPlaying && audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
  }, [initialIsPlaying]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.src = audioSrc;
    audioRef.current.load();
    if (isPlaying) {
      audioRef.current.play().catch(() => {});
    }
    setCurrentTime(0);
  }, [audioSrc, isPlaying]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = isMuted ? 0 : volume;
    audioRef.current.muted = isMuted;
  }, [volume, isMuted]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    if (!audioRef.current) return;
    if (sleepTimerRef.current) {
      window.clearTimeout(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (sleepMs > 0 && isPlaying) {
      sleepTimerRef.current = window.setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.pause();
          setIsPlaying(false);
          onPause?.();
        }
      }, sleepMs);
    }
  }, [sleepMs, isPlaying, onPause]);

  const progressPercentage = (currentTime / duration) * 100;
  const markers = episode?.markers || [];
  const goToMarker = (i: number) => {
    if (!audioRef.current) return;
    const t = markers[i] || 0;
    audioRef.current.currentTime = t;
    setCurrentMarkerIndex(i);
  };
  const goPrevMarker = () => {
    if (!markers.length) return;
    const i = Math.max(0, currentMarkerIndex - 1);
    goToMarker(i);
  };
  const goNextMarker = () => {
    if (!markers.length) return;
    const i = Math.min(markers.length - 1, currentMarkerIndex + 1);
    goToMarker(i);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-emerald-200 shadow-2xl z-50 safe-area-bottom">
      <div className="container mx-auto px-4 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 space-y-3 sm:space-y-0">
          {/* Episode Info */}
          <div className="flex items-center space-x-4 flex-1 min-w-0">
            <img
              src={episode.image}
              alt={episode.title}
              className="w-16 h-16 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-emerald-900 truncate">{episode.title}</h4>
              <p className="text-emerald-700 text-sm">{episode.guest}</p>
            </div>
            <button
              onClick={() => setIsLiked(!isLiked)}
              className={`p-2 rounded-full transition-colors duration-300 ${
                isLiked 
                  ? 'text-red-500 bg-red-50' 
                  : 'text-emerald-600 hover:text-red-500 hover:bg-red-50'
              }`}
            >
              <Heart className={`w-5 h-5 ${isLiked ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Player Controls */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => { if (audioRef.current && !isLive) { audioRef.current.currentTime = Math.max(0, (audioRef.current.currentTime || 0) - 10); } }}
              className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            
            <button
              onClick={togglePlayPause}
              className="p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full transition-colors duration-300 shadow-lg"
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            </button>
            
            <button
              onClick={() => { if (audioRef.current && !isLive) { audioRef.current.currentTime = Math.min((audioRef.current.duration || 0), (audioRef.current.currentTime || 0) + 10); } }}
              className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300"
            >
              <SkipForward className="w-5 h-5" />
            </button>

            <button
              onClick={() => setIsShuffled(!isShuffled)}
              className={`hidden sm:inline-flex p-2 rounded-full transition-colors duration-300 ${
                isShuffled 
                  ? 'text-emerald-600 bg-emerald-100' 
                  : 'text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <Shuffle className="w-5 h-5" />
            </button>

            <button
              onClick={() => setIsRepeating(!isRepeating)}
              className={`hidden sm:inline-flex p-2 rounded-full transition-colors duration-300 ${
                isRepeating 
                  ? 'text-emerald-600 bg-emerald-100' 
                  : 'text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <Repeat className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center space-x-3 sm:flex-1 sm:max-w-md">
            <span className="text-sm text-emerald-600 font-mono min-w-[3rem]">
              {isLive ? 'Live' : formatTime(currentTime)}
            </span>
            {!isLive && (
              <div
                ref={progressRef}
                className="flex-1 h-2 bg-emerald-200 rounded-full cursor-pointer relative"
                onClick={handleProgressClick}
              >
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-100"
                  style={{ width: `${progressPercentage}%` }}
                />
                <div
                  className="absolute top-1/2 transform -translate-y-1/2 w-4 h-4 bg-emerald-600 rounded-full shadow-lg"
                  style={{ left: `${progressPercentage}%`, marginLeft: '-8px' }}
                />
              </div>
            )}
            <span className="text-sm text-emerald-600 font-mono min-w-[3rem]">
              {isLive ? 'Live' : formatTime(duration)}
            </span>
            {!isLive && (
              <div className="flex items-center ml-2">
                <span className="text-xs sm:text-sm text-emerald-700 mr-1">Speed</span>
                <select
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(parseFloat(e.target.value))}
                  className="px-2 py-1 text-xs sm:text-sm border border-emerald-200 rounded"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={0.75}>0.75x</option>
                  <option value={1}>1x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                </select>
              </div>
            )}
            {!isLive && markers.length > 0 && (
              <div className="hidden sm:flex items-center space-x-2 ml-2">
                <button onClick={goPrevMarker} className="px-2 py-1 text-xs bg-emerald-100 text-emerald-800 rounded">Prev Ayah</button>
                <button onClick={goNextMarker} className="px-2 py-1 text-xs bg-emerald-100 text-emerald-800 rounded">Next Ayah</button>
              </div>
            )}
          </div>

          {/* Volume & Actions */}
          <div className="flex items-center space-x-3">
            <button
              onClick={toggleMute}
              className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-28 h-2 bg-emerald-200 rounded-full appearance-none cursor-pointer"
            />

            {!isLive && (
              <div className="hidden sm:flex items-center space-x-2">
                <button
                  onClick={() => setLoopA(currentTime)}
                  className="px-2 py-1 text-xs bg-emerald-100 text-emerald-800 rounded"
                >
                  A
                </button>
                <button
                  onClick={() => setLoopB(currentTime)}
                  className="px-2 py-1 text-xs bg-emerald-100 text-emerald-800 rounded"
                >
                  B
                </button>
                <button
                  onClick={() => setAbLoopEnabled((v) => !v)}
                  className={`px-2 py-1 text-xs rounded ${abLoopEnabled ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-800'}`}
                >
                  Loop AB
                </button>
              </div>
            )}

            {!isLive && (
              <select
                value={sleepMs}
                onChange={(e) => setSleepMs(parseInt(e.target.value))}
                className="ml-2 px-2 py-1 text-xs border border-emerald-200 rounded"
              >
                <option value={0}>Sleep Off</option>
                <option value={900000}>Sleep 15m</option>
                <option value={1800000}>Sleep 30m</option>
                <option value={3600000}>Sleep 60m</option>
              </select>
            )}

            <button className="hidden sm:inline-flex p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300">
              <Share2 className="w-5 h-5" />
            </button>

            <button className="hidden sm:inline-flex p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300">
              <Download className="w-5 h-5" />
            </button>

            <button className="hidden sm:inline-flex p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300">
              <Maximize2 className="w-5 h-5" />
            </button>

            <button
              onClick={() => {
                try { if (audioRef.current) { audioRef.current.pause(); } } catch {}
                onPause?.();
                if (typeof window !== 'undefined') {
                  window.requestAnimationFrame(() => onClose?.());
                }
              }}
              className="p-2 text-red-600 hover:text-red-700 hover:bg-red-100 rounded-full transition-colors duration-300"
              aria-label="Close Player"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
      {!audioSrc && (
        <div className="container mx-auto px-4">
          <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-2">Audio source missing. If this was an uploaded preview, open it in the same tab/session.</div>
        </div>
      )}
      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        onTimeUpdate={() => {
          if (!audioRef.current) return;
          const t = audioRef.current.currentTime || 0;
          setCurrentTime(t);
          if (!isLive && abLoopEnabled && loopA !== null && loopB !== null && loopB > loopA && t > loopB) {
            audioRef.current.currentTime = loopA;
          }
          if (!isLive) {
            const now = Date.now();
            if (now - lastPersistRef.current > 3000) {
              lastPersistRef.current = now;
              try {
                localStorage.setItem('quran_resume_' + audioSrc, String(t));
              } catch { void 0; }
            }
          }
          if (!isLive && markers.length) {
            let idx = currentMarkerIndex;
            if (markers[idx] !== undefined && t < markers[idx]) {
              while (idx > 0 && t < markers[idx]) idx--;
            } else {
              while (idx + 1 < markers.length && t >= markers[idx + 1]) idx++;
            }
            if (idx !== currentMarkerIndex) setCurrentMarkerIndex(idx);
          }
        }}
        onLoadedMetadata={() => {
          if (!audioRef.current) return;
          const d = audioRef.current.duration;
          setDuration(!isFinite(d) || isNaN(d) ? 0 : d);
          if (!isLive) {
            try {
              const saved = parseFloat(localStorage.getItem('quran_resume_' + audioSrc) || '0');
              if (saved && isFinite(saved) && saved > 0 && saved < (audioRef.current.duration || 0)) {
                audioRef.current.currentTime = saved;
              }
            } catch { void 0; }
          }
        }}
        onError={() => {
          if (!audioSrc) return;
          const next = altQueueRef.current.shift();
          if (next) {
            setAudioSrc(next);
            return;
          }
          if (audioSrc.startsWith('https://')) {
            setAudioSrc('http://' + audioSrc.slice(8));
          } else if (audioSrc.startsWith('http://')) {
            setAudioSrc('https://' + audioSrc.slice(7));
          }
        }}
        onEnded={() => {
          if (audioRef.current && !isLive) {
            if (abLoopEnabled && loopA !== null && loopB !== null && loopB > loopA) {
              audioRef.current.currentTime = loopA;
              audioRef.current.play().catch(() => {});
              setIsPlaying(true);
              return;
            }
            if (isRepeating) {
              audioRef.current.currentTime = 0;
              audioRef.current.play().catch(() => {});
              setIsPlaying(true);
              return;
            }
          }
          setIsPlaying(false);
          onEnded?.();
        }}
        muted={isMuted}
      />
      {!isLive && (
        <div className="container mx-auto px-4 pb-3">
          <div className="flex flex-wrap gap-2">
            {bookmarks.map((b, i) => (
              <button
                key={i}
                onClick={() => { if (audioRef.current) audioRef.current.currentTime = b; }}
                className="px-2 py-1 text-xs bg-emerald-50 text-emerald-800 rounded border border-emerald-200"
              >
                {formatTime(b)}
              </button>
            ))}
            <button
              onClick={() => {
                const t = currentTime;
                const next = [...bookmarks, t].sort((a,b)=>a-b);
                setBookmarks(next);
                try { localStorage.setItem('quran_bookmarks_' + audioSrc, JSON.stringify(next)); } catch { void 0; }
              }}
              className="px-2 py-1 text-xs bg-emerald-600 text-white rounded"
            >
              Add Bookmark
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
