import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { RecommendationsClient } from './RecommendationsClient'

export const dynamic = 'force-dynamic'

export default function RecommendationsPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />

      {/* Header Section */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1128px] mx-auto px-6 py-6">
          <h1 className="text-2xl font-semibold text-gray-900">
            AI-Powered Recommendations
          </h1>
          <p className="text-gray-600 text-sm mt-1">
            Discover high-value leads based on your sales patterns
          </p>
        </div>
      </div>

      <div className="flex">
        <Sidebar />
        <Suspense fallback={<div className="flex-1" />}>
          <RecommendationsClient />
        </Suspense>
      </div>
    </div>
  )
}