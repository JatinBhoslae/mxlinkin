import { Suspense } from 'react'
import { InterviewSchedulingClient } from './InterviewSchedulingClient'

export const dynamic = 'force-dynamic'

export default function InterviewSchedulingPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1128px] mx-auto px-6 py-6">
          <h1 className="text-2xl font-semibold text-gray-900">Interview Schedule</h1>
          <p className="mt-1 text-gray-600">Manage your job interviews and feedback</p>
        </div>
      </div>

      <div className="max-w-[1128px] mx-auto px-6 py-6">
        <Suspense fallback={<div className="text-center py-12">Loading...</div>}>
          <InterviewSchedulingClient />
        </Suspense>
      </div>
    </div>
  )
}
