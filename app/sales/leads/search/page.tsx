import { Header } from '@/components/Header'
import { Suspense } from 'react'
import { LeadSearchClient } from './LeadSearchClient'

export const dynamic = 'force-dynamic'

export default function LeadSearchPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Suspense fallback={<div>Loading...</div>}>
          <LeadSearchClient />
        </Suspense>
      </main>
    </div>
  )
}
