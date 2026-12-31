import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import ConnectionsClient from '@/app/network/ConnectionsClient'

export default async function ConnectionsPage() {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#F3F2EF]">
      <Header />
      <main className="mx-auto w-full max-w-[850px] px-3 py-4 sm:px-6 sm:py-6 space-y-6">
        <ConnectionsClient />
        <Footer variant="compact" className="pt-2 pb-6" />
      </main>
    </div>
  )
}
