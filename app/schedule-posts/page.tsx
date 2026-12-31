import { Suspense } from 'react'
import { SchedulePostsClient } from './SchedulePostsClient'

export const dynamic = 'force-dynamic'

export default function SchedulePostsPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Suspense fallback={<div className="flex-1" />}>
        <SchedulePostsClient />
      </Suspense>
    </div>
  )
}