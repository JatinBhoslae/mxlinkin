import { auth } from '@/auth'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import ProfileClient from '@/app/profile/ProfileClient'

export const dynamic = 'force-dynamic'

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>
}) {
  const { userId } = await params
  const session = await auth()

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col">
      <Header />
      <main className="flex-1 py-4 sm:py-6 lg:py-8">
        <div className="mx-auto max-w-[1128px] px-3 sm:px-4 lg:px-6">
          <ProfileClient
            userId={userId}
            currentUser={
              session?.user
                ? {
                    id: session.user.id,
                    name: session.user.name,
                    email: session.user.email,
                    image: session.user.image,
                  }
                : null
            }
          />
        </div>
      </main>
      <Footer />
    </div>
  )
}
