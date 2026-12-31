import { Suspense } from 'react'
import { DocumentManagementClient } from './DocumentManagementClient'

export const dynamic = 'force-dynamic'

export default function DocumentManagementPage() {
  return (
    <div className="min-h-screen bg-white">
      <Suspense fallback={<div className="flex-1" />}>
        <DocumentManagementClient />
      </Suspense>
    </div>
  )
}
