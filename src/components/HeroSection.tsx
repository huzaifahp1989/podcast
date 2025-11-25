import { useEffect, useState } from 'react';
import { Radio, Users, Calendar, Clock, X, Eye } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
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
  featured?: boolean;
  viewers?: number;
};

const tabs = [
  { id: 'live', label: 'Live Radio', icon: Radio },
  { id: 'featured', label: 'Featured Episodes', icon: Calendar },
  { id: 'scholars', label: 'Featured Scholars', icon: Users }
];

interface HeroSectionProps {
  onPlayEpisode?: (episode: any) => void;
  isLivePlaying?: boolean;
  onClosePlayer?: () => void;
}

export default function HeroSection({ onPlayEpisode, isLivePlaying, onClosePlayer }: HeroSectionProps) {
  const [activeTab, setActiveTab] = useState('live');
  const [emblaRef] = useEmblaCarousel({ loop: true }, [Autoplay({ delay: 5000 })]);
  const [featuredItems, setFeaturedItems] = useState<UploadItem[]>([]);
  

  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem('uploads') || '[]');
      const items = (Array.isArray(data) ? data : []).filter((i: UploadItem) => i.featured && i.type !== 'youtube');
      setFeaturedItems(items);
    } catch {
      setFeaturedItems([]);
    }
  }, []);

  

  const recordView = (itemId: number) => {
    setFeaturedItems(prev => {
      const next = prev.map(u => u.id === itemId ? { ...u, viewers: (u.viewers || 0) + 1 } : u);
      try {
        const all = JSON.parse(localStorage.getItem('uploads') || '[]');
        const updated = Array.isArray(all) ? all.map((u: any) => u.id === itemId ? { ...u, viewers: (u.viewers || 0) + 1 } : u) : all;
        localStorage.setItem('uploads', JSON.stringify(updated));
      } catch {}
      return next;
    });
  };

  return (
    <section className="relative bg-white text-emerald-900 overflow-hidden">
      <div className="relative z-10 container mx-auto px-4 py-10 sm:py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold tracking-tight mb-3 text-emerald-900">
            Islam media podcast
          </h1>
          <p className="text-lg sm:text-xl md:text-2xl text-emerald-700 mb-4">
            Islamic Wisdom Through Modern Media
          </p>
          <p className="text-base md:text-lg text-emerald-700 max-w-4xl mx-auto">Discover authentic Islamic teachings, inspiring conversations, and spiritual guidance through our comprehensive podcast platform featuring renowned scholars, educators, and community leaders.</p>
          <div className="mt-6 flex items-center justify-center flex-wrap gap-3 sm:space-x-4">
            <Link
              to="/upload"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-6 rounded-full transition-colors duration-300"
            >
              Upload Media
            </Link>
            <a
              href="#episodes"
              className="bg-amber-500 hover:bg-amber-600 text-emerald-900 font-bold py-3 px-6 rounded-full transition-colors duration-300 shadow-lg"
            >
              Browse Episodes
            </a>
          </div>
        </div>

        

        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-emerald-50 rounded-full p-1 flex space-x-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 sm:px-6 sm:py-3 rounded-full text-sm sm:text-base font-medium transition-all duration-300 flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? 'bg-amber-500 text-emerald-900 shadow-lg'
                      : 'text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="mb-12">
          {activeTab === 'live' && (
            <div className="text-center">
              <div className="bg-emerald-50 rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto">
                <div className="flex items-center justify-center mb-6">
                  <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse mr-3"></div>
                  <h3 className="text-2xl font-bold">Now Playing: Live Radio</h3>
                </div>
                <p className="text-emerald-700 mb-6">24/7 Islamic content, prayers, and live discussions</p>
                <div className="flex items-center justify-center gap-3">
                  <button 
                    onClick={() => onPlayEpisode?.({
                      id: 0,
                      title: "LIVEIslam Radio - 24/7 Islamic Content",
                      guest: "Live Stream",
                      duration: "Live",
                      image: "https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=Live%20radio%20broadcast%20studio%2C%20Islamic%20radio%20station%2C%20professional%20broadcasting%20equipment%2C%20warm%20lighting%2C%20live%20streaming%20atmosphere&image_size=square_hd"
                    })}
                    className="bg-amber-500 hover:bg-amber-600 text-emerald-900 font-bold py-4 px-8 rounded-full text-lg transition-colors duration-300 flex items-center space-x-3"
                  >
                    <Radio className="w-6 h-6" />
                    <span>Listen Live</span>
                  </button>
                  {isLivePlaying && (
                    <button
                      onClick={() => onClosePlayer?.()}
                      className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold py-4 px-6 rounded-full text-lg transition-colors duration-300 flex items-center space-x-2"
                      aria-label="Close Live Radio"
                    >
                      <X className="w-5 h-5" />
                      <span>Close</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'featured' && (
            featuredItems.length === 0 ? (
              <div className="bg-emerald-50 rounded-2xl p-10 text-center">
                <h3 className="text-2xl font-bold mb-3">No featured items yet</h3>
                <p className="text-emerald-700 mb-6">Upload media and mark it as featured to show here</p>
                <Link
                  to="/upload"
                  className="bg-amber-500 hover:bg-amber-600 text-emerald-900 font-bold py-3 px-6 rounded-full transition-colors duration-300 inline-block"
                >
                  Upload Now
                </Link>
              </div>
            ) : (
              <div className="relative" ref={emblaRef}>
                <div className="overflow-hidden rounded-2xl">
                  <div className="flex">
                    {featuredItems.map((item) => (
                      <div key={item.id} className="flex-[0_0_100%] min-w-0">
                        <div className="bg-emerald-50 rounded-2xl p-6 sm:p-8 mx-2">
                          <div className={`grid ${item.type === 'audio' ? 'md:grid-cols-1' : 'md:grid-cols-2'} gap-8 items-center`}>
                            <div>
                              <h3 className="text-xl sm:text-2xl md:text-3xl font-bold mb-4">{item.title}</h3>
                              {item.description && (
                                <p className="text-emerald-700 mb-4">{item.description}</p>
                              )}
                              <div className="flex items-center space-x-4 text-emerald-700 mb-6">
                                {item.category && (
                                  <div className="flex items-center space-x-1">
                                    <Calendar className="w-4 h-4" />
                                    <span>{item.category}</span>
                                  </div>
                                )}
                                {item.channelName && (
                                  <div className="flex items-center space-x-1">
                                    <Users className="w-4 h-4" />
                                    <span>{item.channelName}</span>
                                  </div>
                                )}
                              </div>
                              <button
                                className="bg-amber-500 opacity-80 cursor-not-allowed text-emerald-900 font-bold py-3 px-6 rounded-full"
                              >
                                Play (host required)
                              </button>
                            </div>
                            {item.type !== 'audio' && (
                              <div className="relative">
                                  <>
                                    <img
                                      src={item.thumbnailUrl || "https://picsum.photos/seed/featured-thumb/1200/675"}
                                      alt={item.title}
                                      className="w-full h-48 sm:h-64 object-cover rounded-xl shadow-2xl"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent rounded-xl"></div>
                                    <div className="absolute bottom-3 right-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full flex items-center space-x-1">
                                      <Eye className="w-3 h-3" />
                                      <span>{item.viewers || 0}</span>
                                    </div>
                                  </>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}

          {activeTab === 'scholars' && (
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { episodes: 24 },
                { episodes: 18 },
                { episodes: 15 }
              ].map((scholar, index) => (
                <div key={index} className="bg-emerald-50 rounded-xl p-6 text-center">
                  <div className="w-20 h-20 bg-amber-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <Users className="w-10 h-10 text-emerald-900" />
                  </div>
                  <p className="text-amber-300 font-semibold">{scholar.episodes} Episodes</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { icon: Calendar, label: "Episodes", value: "100+", color: "text-amber-300" },
            { icon: Users, label: "Guests", value: "50+", color: "text-emerald-300" },
            { icon: Clock, label: "24/7 Radio", value: "Live", color: "text-red-300" },
            { icon: Radio, label: "Community", value: "5K+", color: "text-blue-300" }
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-emerald-50 rounded-xl p-6 text-center">
                <Icon className={`w-8 h-8 mx-auto mb-3 ${stat.color}`} />
                <div className={`text-3xl font-bold mb-1 ${stat.color}`}>{stat.value}</div>
                <div className="text-emerald-700">{stat.label}</div>
              </div>
            );
          })}
        </div>

        
      </div>
    </section>
  );
}
