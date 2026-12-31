import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Suspense } from 'react'
import { CreatorAnalyticsClient } from '../CreatorAnalyticsClient'

export const dynamic = 'force-dynamic'

export default function CreatorAnalyticsPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <Suspense fallback={<div>Loading...</div>}>
          <CreatorAnalyticsClient />
        </Suspense>
      </div>
    </div>
  )
}
