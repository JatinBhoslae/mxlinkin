import { Suspense } from 'react'
import { SalesLeadsClient } from './SalesLeadsClient'

export const dynamic = 'force-dynamic'

export default function SavedLeadsPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Suspense fallback={<div className="flex-1" />}>
        <SalesLeadsClient />
      </Suspense>
    </div>
  )
}