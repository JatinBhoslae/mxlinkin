import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { RecommendationRequestsClient } from './RecommendationRequestsClient'

export const dynamic = 'force-dynamic'

export default function RecommendationRequestsPage() {
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          <Suspense fallback={<div className="p-6">Loading...</div>}>
            <RecommendationRequestsClient />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
