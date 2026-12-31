import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Suspense } from 'react'
import { ProfileAnalyticsClient } from './ProfileAnalyticsClient'

export const dynamic = 'force-dynamic'

export default function ProfileAnalyticsPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#f8f6f2]">
      <Header />
      <main className="platform-shell flex-1 py-6 sm:py-8">
        <Suspense fallback={
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading analytics...</p>
          </div>
        }>
          <ProfileAnalyticsClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
