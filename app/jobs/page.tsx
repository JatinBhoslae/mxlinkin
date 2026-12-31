import { Suspense } from 'react'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { JobsLeftSidebar, JobsUserProfile } from '@/components/JobsLeftSidebar'
import { JobsClient, JobsInitialData } from './JobsClient'
import { JobItem } from '@/components/JobCard'
import GuestJobsClient from './GuestJobsClient'

export const dynamic = 'force-dynamic'

export default async function JobsPage() {
  const session = await auth()

  let userProfile: JobsUserProfile | null = null
  let savedJobIds: string[] = []
  let appliedJobIds: string[] = []
  let userSkills: string[] = []
  let openToWorkRoles: string[] = []
  let openToWorkLocations: string[] = []
  let openToWorkJobTypes: string[] = []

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
          },
        },
        companyAdminRoles: {
          include: {
            company: {
              select: {
                id: true,
                name: true,
                logoUrl: true,
              },
            },
          },
        },
      },
    })

    if (dbUser) {
      const userId = dbUser.id
      const currentExperience = dbUser.profile?.experiences?.[0]
      const userCompanyName = currentExperience?.company || dbUser.profile?.company || null

      let matchedCompanyLogo: string | null = null
      if (userCompanyName && userCompanyName.trim()) {
        const companyRec = await prisma.company.findFirst({
          where: {
            name: { equals: userCompanyName.trim(), mode: 'insensitive' },
          },
          select: { logoUrl: true },
        })
        matchedCompanyLogo = companyRec?.logoUrl || null
      } else if (dbUser.companyAdminRoles?.[0]?.company) {
        matchedCompanyLogo = dbUser.companyAdminRoles[0].company.logoUrl || null
      }

      userProfile = {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        image: dbUser.image || dbUser.profile?.photoUrl || null,
        headline: dbUser.profile?.headline || null,
        company: userCompanyName,
        companyLogo: matchedCompanyLogo,
        location: dbUser.profile?.location || null,
        bannerUrl: dbUser.profile?.bannerKey || null,
      }

      userSkills = dbUser.profile?.skills?.map((s) => s.name) || []
      openToWorkRoles = dbUser.profile?.openToWorkRoles || []
      openToWorkLocations = dbUser.profile?.openToWorkLocations || []
      openToWorkJobTypes = dbUser.profile?.openToWorkJobTypes || []

      // Fetch saved and applied job IDs for the current user
      const [savedList, appliedList] = await Promise.all([
        prisma.savedJob.findMany({
          where: { userId },
          select: { jobId: true },
        }),
        prisma.jobApplication.findMany({
          where: { userId },
          select: { jobId: true },
        }),
      ])

      savedJobIds = savedList.map((s) => s.jobId)
      appliedJobIds = appliedList.map((a) => a.jobId)
    }
  }

  // Fetch genuine OPEN jobs from database
  const dbJobs = await prisma.job.findMany({
    where: { status: 'OPEN' },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      title: true,
      company: true,
      location: true,
      employmentType: true,
      jobType: true,
      salaryMin: true,
      salaryMax: true,
      salaryCurrency: true,
      description: true,
      requiredSkills: true,
      createdAt: true,
      _count: {
        select: { applications: true },
      },
    },
  })

  // Map jobs to JobItem interface
  const initialJobs: JobItem[] = dbJobs.map((j) => ({
    id: j.id,
    title: j.title,
    company: j.company,
    location: j.location,
    employmentType: j.employmentType,
    jobType: j.jobType,
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    salaryCurrency: j.salaryCurrency,
    description: j.description,
    requiredSkills: j.requiredSkills,
    createdAt: j.createdAt.toISOString(),
    applicationCount: j._count.applications,
  }))

  // Guests see the public search layout; the existing signed-in jobs page remains below.
  if (!session?.user) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
        <Header />
        <GuestJobsClient jobs={initialJobs} />
        <Footer variant="compact" className="w-full px-4 py-5" />
      </div>
    )
  }

  const initialData: JobsInitialData = {
    jobs: initialJobs,
    savedJobIds,
    appliedJobIds,
    userProfile,
    userSkills,
    openToWorkRoles,
    openToWorkLocations,
    openToWorkJobTypes,
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F2EF]">
      <Header />

      <main className="flex-1 py-4 sm:py-6">
        <div className="mx-auto max-w-[1064px] px-3 sm:px-4 lg:px-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[282px_minmax(0,1fr)]">
            {/* Left Column: Dedicated Jobs Left Sidebar */}
            <div className="w-full">
              <JobsLeftSidebar user={userProfile} />
              <Footer variant="sidebar" className="mt-5 px-2" />
            </div>

            {/* Right Column: Main Jobs Content & Listings */}
            <div className="min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:self-start lg:overflow-y-auto lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden">
              <Suspense
                fallback={
                  <div className="rounded-xl border border-[#E5E7EB] bg-white p-12 text-center shadow-xs">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#0A66C2] border-t-transparent"></div>
                    <p className="mt-4 text-sm font-medium text-slate-500">
                      Loading MXLinkin job opportunities...
                    </p>
                  </div>
                }
              >
                <JobsClient initialData={initialData} />
              </Suspense>
            </div>
          </div>
        </div>
      </main>

    </div>
  )
}
