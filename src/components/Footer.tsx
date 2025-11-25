import { Radio, Mail, Youtube } from 'lucide-react';

export default function Footer() {
  let contactEmail = '';
  try {
    const raw = localStorage.getItem('imc_settings') || '{}';
    const s = JSON.parse(raw);
    contactEmail = s?.contactEmail || '';
  } catch {}
  return (
    <footer className="bg-white text-emerald-900">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center">
                <Radio className="w-4 h-4 text-emerald-900" />
              </div>
              <span className="text-xl font-bold">Islam Media Central</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-700" />
              <a href={contactEmail ? `mailto:${contactEmail}` : undefined} className="text-emerald-700">{contactEmail || 'Set contact email in Admin'}</a>
            </div>
            <div className="flex items-center gap-2">
              <Youtube className="w-4 h-4 text-emerald-700" />
              <span className="text-emerald-700">YouTube</span>
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold">Quick Links</h3>
            <div className="flex flex-wrap gap-2">
              <a href="/" className="text-emerald-700 hover:text-amber-600">Home</a>
              <a href="/video" className="text-emerald-700 hover:text-amber-600">Videos</a>
              <a href="/podcasts" className="text-emerald-700 hover:text-amber-600">Podcasts</a>
              <a href="/quran" className="text-emerald-700 hover:text-amber-600">Quran</a>
              <a href="/speakers" className="text-emerald-700 hover:text-amber-600">Speakers</a>
              <a href="/nasheeds" className="text-emerald-700 hover:text-amber-600">Nasheeds</a>
              <a href="/live-stream" className="text-emerald-700 hover:text-amber-600">Live Stream</a>
            </div>
          </div>
          <div className="space-y-2 text-sm text-emerald-700">
            <div>© Islam Media Central</div>
            <div>All content belongs to its respective owners.</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
