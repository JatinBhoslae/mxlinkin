import { Suspense } from 'react'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import MessagingPageClient from '@/app/messaging/MessagingPageClient'

export default async function MessagingPage() {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <Suspense fallback={<div className="platform-panel rounded-[2rem] p-10 text-center">Loading messages...</div>}>
      <MessagingPageClient />
    </Suspense>
  )
}