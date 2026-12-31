import { Suspense } from 'react'
import { auth } from '@/auth'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import InterestsClient from '@/app/network/InterestsClient'

export const dynamic = 'force-dynamic'

export default async function InterestsPage() {
  const session = await auth()

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f8f6f2]">
      <Header />
      <div className="platform-shell flex-1 py-6 sm:py-8">
        <Suspense fallback={<div className="platform-panel rounded-[2rem] p-10 text-center">Loading interests...</div>}>
          <InterestsClient isAuthenticated={Boolean(session?.user?.id)} />
        </Suspense>
      </div>
      <Footer variant="compact" className="w-full px-4 py-5" />
    </div>
  )
}
