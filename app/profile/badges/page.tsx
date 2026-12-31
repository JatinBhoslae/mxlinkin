import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import BadgesClient from './BadgesClient'

export default async function BadgesPage() {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#F3F2EF] flex flex-col justify-between">
      <div>
        <Header />
        <main className="mx-auto w-full max-w-[1128px] px-3 sm:px-4 py-4 sm:py-6">
          <BadgesClient />
        </main>
      </div>
      <Footer variant="compact" className="pt-2 pb-6" />
    </div>
  )
}
