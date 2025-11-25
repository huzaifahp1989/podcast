import { useState } from 'react';
import { Menu, X, Radio, Search, Moon, Sun } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '@/hooks/useTheme';

export default function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const loc = useLocation();
  const { isDark, toggleTheme } = useTheme();

  const navItems = [
    { name: 'Home', href: '/' },
    { name: 'Videos', href: '/video' },
    { name: 'Podcasts', href: '/podcasts' },
    { name: 'Quran', href: '/quran' },
    { name: 'Speakers', href: '/speakers' },
    { name: 'Nasheeds', href: '/nasheeds' },
    { name: 'Live Stream', href: '/live-stream' },
    { name: 'Upload', href: '/upload' },
    { name: 'Admin', href: '/admin' }
  ];

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    const qp = new URLSearchParams({ q: term });
    navigate(`/video?${qp.toString()}`);
    setIsMenuOpen(false);
  };

  return (
    <nav className="bg-white/95 backdrop-blur-sm shadow-lg border-b border-blue-100" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="container mx-auto px-4">
        
        {/* Mobile Quick Nav (compact) */}
        <div className="md:hidden py-1 border-t border-blue-100">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {navItems.map((item) => (
              <Link
                key={`m-${item.name}`}
                to={item.href}
                className="px-2 py-1 rounded-full bg-emerald-600 text-white text-xs whitespace-nowrap"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between h-12 md:h-16">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 md:w-8 md:h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <Radio className="w-4 h-4 text-white" />
            </div>
            <span className="text-base md:text-xl font-bold text-blue-900">Islam Media Central</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6 lg:space-x-8">
            {navItems.map((item) => (
              item.href.startsWith('/') ? (
                <Link
                  key={item.name}
                  to={item.href}
                  className="text-blue-700 hover:text-blue-900 font-medium transition-colors duration-300"
                >
                  {item.name}
                </Link>
              ) : (
                <a
                  key={item.name}
                  href={item.href}
                  className="text-blue-700 hover:text-blue-900 font-medium transition-colors duration-300"
                >
                  {item.name}
                </a>
              )
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center space-x-3 lg:space-x-4">
            <form onSubmit={onSearch} className="flex items-center gap-2">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search videos, podcasts, speakers"
                className="px-3 py-2 rounded-lg border border-blue-200 text-blue-900 placeholder-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
              />
              <button type="submit" className="p-2 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded-full transition-colors duration-300">
                <Search className="w-5 h-5" />
              </button>
            </form>
            <button onClick={toggleTheme} className="p-2 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded-full transition-colors duration-300" aria-label="Toggle theme">
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-100 rounded-full transition-colors duration-300 border border-emerald-200"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>


        

        {isMenuOpen && (
          <div className="md:hidden fixed top-16 left-0 right-0 bottom-0 z-[90] bg-white overflow-auto border-t border-emerald-100">
            <div className="p-4 flex flex-col space-y-4">
              {navItems.map((item) => (
                item.href.startsWith('/') ? (
                  <Link
                    key={item.name}
                    to={item.href}
                    className="text-emerald-700 hover:text-emerald-900 font-medium transition-colors duration-300"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                ) : (
                  <a
                    key={item.name}
                    href={item.href}
                    className="text-emerald-700 hover:text-emerald-900 font-medium transition-colors duration-300"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.name}
                  </a>
                )
              ))}
              <div className="flex items-center space-x-4 pt-4 border-t border-emerald-100">
                <form onSubmit={onSearch} className="flex items-center gap-2 w-full">
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search"
                    className="flex-1 px-3 py-2 rounded-lg border border-emerald-200"
                  />
                  <button type="submit" className="px-3 py-2 rounded-lg bg-emerald-600 text-white">Go</button>
                </form>
                <button onClick={toggleTheme} className="p-2 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-100 rounded-full transition-colors duration-300" aria-label="Toggle theme">
                  {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
