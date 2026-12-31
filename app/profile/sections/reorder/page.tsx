import { Suspense } from 'react'
import { ProfileSectionReorderClient } from '../../ProfileSectionReorderClient'

export const dynamic = 'force-dynamic'

export default function ProfileSectionOrderPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProfileSectionReorderClient />
    </Suspense>
  )
}
