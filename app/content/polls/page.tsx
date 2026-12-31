import { Suspense } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { CreatePollClient } from './CreatePollClient'

export const dynamic = 'force-dynamic'

export default function CreatePollPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <Suspense fallback={<div className="flex-1" />}>
          <CreatePollClient />
        </Suspense>
      </div>
    </div>
  )
}
