import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Suspense } from 'react'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { SalaryClient } from './SalaryClient'

export const dynamic = 'force-dynamic'

export default async function SalaryPage() {
  const session = await auth()

  let initialRole = 'Software Engineer'
  let initialLocation = ''

  if (session?.user?.email) {
    const dbUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        profile: {
          select: {
            headline: true,
            location: true,
            experiences: {
              orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
              take: 1,
              select: { title: true, location: true },
            },
          },
        },
      },
    })

    if (dbUser?.profile) {
      if (dbUser.profile.experiences?.[0]?.title) {
        initialRole = dbUser.profile.experiences[0].title
      } else if (dbUser.profile.headline) {
        initialRole = dbUser.profile.headline.split(/[@|•,-]/)[0]?.trim() || 'Software Engineer'
      }

      if (dbUser.profile.location) {
        initialLocation = dbUser.profile.location
      } else if (dbUser.profile.experiences?.[0]?.location) {
        initialLocation = dbUser.profile.experiences[0].location
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-[1128px] px-4 py-6 sm:px-6">
        <Suspense
          fallback={
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="h-64 bg-gray-300 rounded"></div>
            </div>
          }
        >
          <SalaryClient
            initialRole={initialRole}
            initialLocation={initialLocation}
          />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
