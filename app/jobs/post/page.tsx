import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Suspense } from 'react'
import { PostJobClient } from './PostJobClient'

export const dynamic = 'force-dynamic'

export default function PostJobPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#f8f6f2]">
      <Header />
      <main className="flex-1 py-6 sm:py-10 px-4 sm:px-6">
        <Suspense fallback={<div className="text-center py-12 text-sm text-gray-500">Loading...</div>}>
          <PostJobClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
