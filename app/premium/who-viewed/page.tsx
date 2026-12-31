import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Suspense } from 'react'
import { WhoViewedClient } from '../WhoViewedClient'

export default function WhoViewedPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          <Suspense fallback={<div className="animate-pulse h-96 bg-gray-200 rounded" />}>
            <WhoViewedClient />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export const dynamic = 'force-dynamic'
