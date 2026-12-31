import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { SavedSearchesClient } from './SavedSearchesClient'

export const dynamic = 'force-dynamic'

export default function SavedSearchesPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <Suspense fallback={<div className="flex-1" />}>
          <SavedSearchesClient />
        </Suspense>
      </div>
    </div>
  )
}
