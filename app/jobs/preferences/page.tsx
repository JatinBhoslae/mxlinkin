import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import {
  JobPreferencesClient,
  UserJobPreferences,
  UserQualifications,
} from './JobPreferencesClient'

export const dynamic = 'force-dynamic'

export default async function JobPreferencesPage() {
  const session = await auth()

  let userPreferences: UserJobPreferences = {
    openToWork: false,
    openToWorkRoles: [],
    openToWorkLocations: [],
    openToWorkJobTypes: [],
    openToWorkRemote: null,
  }

  let userQualifications: UserQualifications = {
    skills: [],
    experience: null,
    education: null,
  }

  const isAuthenticated = Boolean(session?.user?.email)

  if (session?.user?.email) {
    const dbUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        profile: {
          include: {
            skills: true,
            experiences: {
              orderBy: [
                { isCurrent: 'desc' },
                { startDate: 'desc' },
              ],
              take: 1,
            },
            educations: {
              orderBy: { startDate: 'desc' },
              take: 1,
            },
          },
        },
      },
    })

    if (dbUser?.profile) {
      userPreferences = {
        openToWork: dbUser.profile.openToWork ?? false,
        openToWorkRoles: dbUser.profile.openToWorkRoles ?? [],
        openToWorkLocations: dbUser.profile.openToWorkLocations ?? [],
        openToWorkJobTypes: dbUser.profile.openToWorkJobTypes ?? [],
        openToWorkRemote: dbUser.profile.openToWorkRemote ?? null,
      }

      userQualifications = {
        skills: dbUser.profile.skills?.map((s) => s.name) || [],
        experience: dbUser.profile.experiences?.[0]
          ? {
              title: dbUser.profile.experiences[0].title,
              company: dbUser.profile.experiences[0].company,
            }
          : null,
        education: dbUser.profile.educations?.[0]
          ? {
              degree: dbUser.profile.educations[0].degree,
              school: dbUser.profile.educations[0].school,
            }
          : null,
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />
      <main className="flex-1">
        <JobPreferencesClient
          initialPreferences={userPreferences}
          initialQualifications={userQualifications}
          isAuthenticated={isAuthenticated}
        />
      </main>
      <Footer />
    </div>
  )
}
