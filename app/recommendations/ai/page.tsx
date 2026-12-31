import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Suspense } from 'react'
import { RecommendationsAIClient } from '../RecommendationsAIClient'

export const dynamic = 'force-dynamic'

export default function AIRecommendationsPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <Suspense fallback={<div>Loading...</div>}>
          <RecommendationsAIClient />
        </Suspense>
      </div>
    </div>
  )
}
