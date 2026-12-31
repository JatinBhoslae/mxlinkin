import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { FeaturedArticlesClient } from './FeaturedArticlesClient'

export const dynamic = 'force-dynamic'

export default function FeaturedArticlesPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        <Suspense fallback={<div className="text-center py-12 text-gray-500">Loading featured articles...</div>}>
          <FeaturedArticlesClient />
        </Suspense>
      </div>
      <Footer />
    </div>
  )
}
