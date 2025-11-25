import { useEffect, useRef, useState } from 'react';
import { listUploads } from '@/lib/dataApi';
import { Clock, Calendar, User, Share2, Download, Heart, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';

type UploadItem = {
  id: number;
  type: 'audio' | 'video' | 'youtube';
  title: string;
  description?: string;
  category?: string;
  speaker?: string;
  channelName?: string;
  tags?: string[];
  createdAt?: string;
  youtubeId?: string;
  youtubeUrl?: string;
  thumbnailUrl?: string;
  fileName?: string;
  fileType?: string;
  viewers?: number;
};

const categories = ["All", "Quran", "Nasheed", "Talks", "Reminders", "Other"];

interface LatestUploadsProps {
  onPlayEpisode?: (episode: any) => void;
  selectedCategory?: string;
  selectedReciter?: string;
  selectedSpeaker?: string;
  filterType?: 'audio' | 'video' | 'youtube';
}

export default function LatestUploads({ onPlayEpisode, selectedCategory: selectedCategoryProp, selectedReciter, selectedSpeaker, filterType }: LatestUploadsProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [likedEpisodes, setLikedEpisodes] = useState<number[]>([]);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [playlist, setPlaylist] = useState<number[]>([]);
  
  const recordView = (itemId: number) => {
    setUploads(prev => {
      const next = prev.map(u => u.id === itemId ? { ...u, viewers: (u.viewers || 0) + 1 } : u);
      try {
        localStorage.setItem('uploads', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const run = async () => {
      const list = await listUploads();
      setUploads(list as UploadItem[]);
    };
    run();
  }, []);

  useEffect(() => {
    try {
      const fav = JSON.parse(localStorage.getItem('favorite_uploads') || '[]');
      const pl = JSON.parse(localStorage.getItem('playlist_uploads') || '[]');
      setFavorites(Array.isArray(fav) ? fav : []);
      setPlaylist(Array.isArray(pl) ? pl : []);
    } catch {}
  }, []);

  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === 'uploads') {
        try {
          const data = JSON.parse(localStorage.getItem('uploads') || '[]')
          setUploads(Array.isArray(data) ? data : [])
        } catch {}
      }
      if (e.key === 'favorite_uploads') {
        try {
          const fav = JSON.parse(localStorage.getItem('favorite_uploads') || '[]');
          setFavorites(Array.isArray(fav) ? fav : []);
        } catch {}
      }
      if (e.key === 'playlist_uploads') {
        try {
          const pl = JSON.parse(localStorage.getItem('playlist_uploads') || '[]');
          setPlaylist(Array.isArray(pl) ? pl : []);
        } catch {}
      }
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [])

  

  const effectiveCategory = selectedCategoryProp ?? selectedCategory;
  let filteredUploads = effectiveCategory === "All"
    ? uploads
    : uploads.filter(item => item.category === effectiveCategory);

  if (filterType) {
    filteredUploads = filteredUploads.filter(item => {
      if (filterType === 'audio') return item.type === 'audio'
      if (filterType === 'video') return item.type === 'video'
      if (filterType === 'youtube') return item.type === 'youtube'
      return false
    })
  }

  if (selectedReciter && selectedReciter !== 'All') {
    filteredUploads = filteredUploads.filter(item => (item.speaker || '').toLowerCase() === selectedReciter.toLowerCase());
  }
  if (selectedSpeaker && selectedSpeaker !== 'All') {
    filteredUploads = filteredUploads.filter(item => (item.speaker || '').toLowerCase() === selectedSpeaker.toLowerCase());
  }

  const toggleFavorite = (id: number) => {
    setFavorites(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try { localStorage.setItem('favorite_uploads', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const addToPlaylist = (id: number) => {
    setPlaylist(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try { localStorage.setItem('playlist_uploads', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const toggleLike = (episodeId: number) => {
    setLikedEpisodes(prev => 
      prev.includes(episodeId) 
        ? prev.filter(id => id !== episodeId)
        : [...prev, episodeId]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-emerald-900 mb-2 sm:mb-4">
            Latest Uploads
          </h2>
          <p className="text-sm sm:text-base text-emerald-700 max-w-2xl mx-auto">
            Discover our most recent episodes featuring authentic Islamic teachings, inspiring conversations, and spiritual guidance.
          </p>
        </div>

        {favorites.length > 0 && (
          <div className="mb-10">
            <div className="bg-white rounded-2xl shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="text-lg font-bold text-emerald-900">Favorites</div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {uploads.filter(u => u.type === 'audio' && favorites.includes(u.id)).map((fav) => {
                  const sessionUrl = (() => { try { return sessionStorage.getItem('upload_audio_' + fav.id) || ''; } catch { return ''; } })();
                  const src = (fav as any).audioUrl || sessionUrl || '';
                  return (
                    <div key={fav.id} className="bg-emerald-50 rounded-xl p-4">
                      <div className="font-semibold text-emerald-900 mb-2 line-clamp-2">{fav.title}</div>
                      <audio controls src={src} className="w-full" />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {uploads.length > 0 && !selectedCategoryProp && (
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8 sm:mb-12">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-3 py-2 sm:px-6 sm:py-3 rounded-full text-sm sm:text-base font-medium transition-all duration-300 ${
                  selectedCategory === category
                    ? 'bg-emerald-600 text-white shadow-lg'
                    : 'bg-white text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        )}

        {/* Uploads Grid */}
        {uploads.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-10 text-center max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-emerald-900 mb-3">No uploads yet</h3>
            <p className="text-emerald-700 mb-6">Add audio or video uploads to see them here</p>
            <Link
              to="/upload"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-full"
            >
              Go to Upload
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredUploads.map((item) => (
            item.type === 'audio' ? (
              <div key={item.id} className="bg-white rounded-2xl shadow p-4 sm:p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xl font-bold text-emerald-900">{item.title}</h3>
                  <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-sm font-medium">{item.category || 'Audio'}</span>
                </div>
                {item.speaker && (
                  <div className="text-emerald-700 text-sm mb-2">Speaker: {item.speaker}</div>
                )}
                {item.description && (
                  <p className="text-emerald-700 mb-4">{item.description}</p>
                )}
                {(() => {
                  const sessionUrl = (() => { try { return sessionStorage.getItem('upload_audio_' + item.id) || ''; } catch { return ''; } })();
                  const src = (item as any).audioUrl || sessionUrl || '';
                  return (
                    <div>
                      <audio controls src={src} className="w-full" />
                      <div className="mt-3 flex items-center gap-2">
                        <button onClick={() => addToPlaylist(item.id)} className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white text-sm">Add to Playlist</button>
                        <button onClick={() => toggleFavorite(item.id)} className={`px-3 py-2 rounded text-sm ${favorites.includes(item.id) ? 'bg-red-500 text-white' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'}`}>{favorites.includes(item.id) ? 'Unfavorite' : 'Favorite'}</button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div key={item.id} className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group">
                <div className="relative">
                  <img
                    src={item.thumbnailUrl || "https://picsum.photos/seed/podcast-thumb/800/450"}
                    alt={item.title}
                    className="w-full h-36 sm:h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="flex items-center justify-between">
                      <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                        {item.category || 'Uncategorized'}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleLike(item.id); }}
                        className={`p-2 rounded-full transition-colors duration-300 ${
                          likedEpisodes.includes(item.id)
                            ? 'bg-red-500 text-white'
                            : 'bg-white/80 text-emerald-700 hover:bg-white'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${likedEpisodes.includes(item.id) ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                </div>
              

                {/* Episode Content */}
                <div className="p-6">
                  <h3 className="text-xl font-bold text-emerald-900 mb-3 line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-emerald-700 mb-4 line-clamp-3">
                    {item.description}
                  </p>

                  {/* Episode Meta */}
                  <div className="space-y-3 mb-6">
                    {item.speaker && (
                      <div className="flex items-center text-emerald-600 text-sm">
                        <User className="w-4 h-4 mr-2" />
                        <span>{item.speaker}</span>
                      </div>
                    )}
                    {item.channelName && (
                      <div className="flex items-center text-emerald-600 text-sm">
                        <User className="w-4 h-4 mr-2" />
                        <span>{item.channelName}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-emerald-600 text-sm">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2" />
                        <span>{item.fileType || 'Video'}</span>
                      </div>
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2" />
                        <span>{formatDate(item.createdAt || new Date().toISOString())}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 text-sm text-emerald-600">
                      <span className="flex items-center space-x-1">
                        <Eye className="w-4 h-4" />
                        <span>{item.viewers || 0}</span>
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300">
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100 rounded-full transition-colors duration-300">
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          ))}
          </div>
        )}

        {uploads.length > 0 && (
          <div className="text-center mt-12">
            <Link
              to="/upload"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 px-8 rounded-full text-lg transition-colors duration-300 shadow-lg"
            >
              Add More Uploads
            </Link>
          </div>
        )}

        
      </div>
    </section>
  );
}
