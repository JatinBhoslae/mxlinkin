import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Suspense } from 'react'
import { BillingClient } from './BillingClient'

export const dynamic = 'force-dynamic'

export default function BillingPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto w-full px-6 py-8">
          <Suspense fallback={<div>Loading...</div>}>
            <BillingClient />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
