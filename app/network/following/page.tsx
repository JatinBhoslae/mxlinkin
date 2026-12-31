import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { NetworkFollowingClient } from '../NetworkFollowingClient'

export const dynamic = 'force-dynamic'

export default async function FollowingPage() {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#F3F2EF]">
      <Header />
      <main className="mx-auto w-full max-w-[850px] px-3 py-4 sm:px-6 sm:py-6">
        <NetworkFollowingClient initialTab="following" />
      </main>
    </div>
  )
}
