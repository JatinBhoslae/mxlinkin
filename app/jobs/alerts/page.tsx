import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { JobAlertsClient } from './JobAlertsClient'

export const dynamic = 'force-dynamic'

export default function JobAlertsPage() {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto">
          <Suspense fallback={<div className="p-6">Loading...</div>}>
            <JobAlertsClient />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
