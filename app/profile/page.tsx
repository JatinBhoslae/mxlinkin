import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import ProfileClient from './ProfileClient'

export const dynamic = 'force-dynamic'

export default async function ProfilePage({
  searchParams,
}: {
  searchParams?: Promise<{ userId?: string }>
}) {
  const session = await auth()

  if (!session?.user?.id) {
    redirect('/auth/signin')
  }

  const resolvedParams = searchParams ? await searchParams : undefined
  const targetUserId = resolvedParams?.userId || session.user.id

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <Header />
      <main className="flex-1 py-4 sm:py-6 lg:py-8">
        <div className="mx-auto max-w-[1128px] px-3 sm:px-4 lg:px-6">
          <ProfileClient
            userId={targetUserId}
            currentUser={{
              id: session.user.id,
              name: session.user.name,
              email: session.user.email,
              image: session.user.image,
            }}
          />
        </div>
      </main>
      <Footer />
    </div>
  )
}
