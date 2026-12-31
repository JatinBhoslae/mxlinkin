import { Suspense } from 'react'
import { InmailClient } from './InmailClient'

export const dynamic = 'force-dynamic'

export default function InmailPage() {
  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-[1128px] mx-auto px-6">
        <Suspense fallback={<div className="text-center py-12">Loading...</div>}>
          <InmailClient />
        </Suspense>
      </div>
    </div>
  )
}
