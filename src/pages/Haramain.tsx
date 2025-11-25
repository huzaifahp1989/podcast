import { useMemo, useState } from 'react';
import { Video, Volume2 } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

export default function Haramain() {
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const settings = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('imc_settings') || '{}') } catch { return {} }
  }, []) as { liveEmbedUrl?: string };
  const base = (settings.liveEmbedUrl || '').trim();
  const src = base ? `${base}${base.includes('?') ? '&' : '?'}autoplay=1&mute=${soundOn ? '0' : '1'}&enablejsapi=1` : '';
  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      <div className="container mx-auto px-4 pt-12 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
              <Video className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-blue-900">Live Stream</h1>
          </div>
          {!base ? (
            <div className="bg-white rounded-2xl shadow p-6 text-blue-700">
              Set the live stream embed URL in Admin settings.
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow overflow-hidden relative">
              <div className="aspect-video">
                <iframe className="w-full h-full" src={src} title="Live Stream" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              </div>
              {!soundOn && (
                <button onClick={() => setSoundOn(true)} className="absolute bottom-4 right-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full flex items-center space-x-2 shadow-lg">
                  <Volume2 className="w-4 h-4" />
                  <span>Play with sound</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
