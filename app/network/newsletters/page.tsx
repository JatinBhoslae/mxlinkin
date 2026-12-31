import { auth } from '@/auth'
import { Header } from '@/components/Header'
import { redirect } from 'next/navigation'
import NewslettersClient from './NewslettersClient'

export default async function NetworkNewslettersPage() {
  const session = await auth()

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#F3F2EF]">
      <Header />
      <main className="mx-auto w-full max-w-[1128px] px-3 sm:px-4 py-4 sm:py-6">
        <NewslettersClient />
      </main>
    </div>
  )
}
