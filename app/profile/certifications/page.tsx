import { Suspense } from 'react'
import { CertificationsClient } from './CertificationsClient'

export const dynamic = 'force-dynamic'

export default function CertificationsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <CertificationsClient />
    </Suspense>
  )
}
