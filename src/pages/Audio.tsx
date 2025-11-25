import { Toaster } from 'sonner'
import Navigation from '../components/Navigation'
import LatestUploads from '../components/LatestUploads'
import Footer from '../components/Footer'

export default function Audio() {
  return (
    <div className="min-h-screen bg-emerald-50">
      <Navigation />
      <main className="pt-4 md:pt-8">
        <div className="container mx-auto px-4">
          <div className="bg-white rounded-2xl shadow p-6 mb-6">
            <div className="text-2xl font-bold text-emerald-900">Audio Library</div>
            <div className="text-emerald-700">Talks, Quran recitations, reminders</div>
          </div>
        </div>
        <LatestUploads filterType="audio" />
      </main>
      <Footer />
      <Toaster position="top-right" />
    </div>
  )
}
