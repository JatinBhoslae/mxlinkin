import { Suspense } from 'react'
import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import ApplicationsClient, {
  JobTrackerData,
  TrackerItem,
} from './ApplicationsClient'

export const dynamic = 'force-dynamic'

export default async function ApplicationsPage() {
  const session = await auth()

  let initialData: JobTrackerData = {
    counts: {
      saved: 0,
      inProgress: 0,
      applied: 0,
      interview: 0,
      archived: 0,
      total: 0,
    },
    saved: [],
    inProgress: [],
    applied: [],
    interview: [],
    archived: [],
  }

  const isAuthenticated = Boolean(session?.user?.email)

  if (session?.user?.email) {
    const dbUser = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    })

    if (dbUser) {
      const userId = dbUser.id

      const [savedJobs, applications] = await Promise.all([
        prisma.savedJob.findMany({
          where: { userId },
          include: {
            job: {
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
                createdAt: true,
                status: true,
              },
            },
          },
          orderBy: { savedAt: 'desc' },
        }),
        prisma.jobApplication.findMany({
          where: { userId },
          include: {
            job: {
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
                createdAt: true,
                status: true,
              },
            },
            interviews: {
              select: {
                id: true,
                scheduledDate: true,
                status: true,
                interviewType: true,
              },
              orderBy: { scheduledDate: 'desc' },
            },
          },
          orderBy: { appliedAt: 'desc' },
        }),
      ])

      const savedItems: TrackerItem[] = savedJobs
        .filter((s) => s.job !== null)
        .map((s) => ({
          id: s.id,
          recordId: s.id,
          type: 'saved' as const,
          jobId: s.job.id,
          title: s.job.title,
          company: s.job.company,
          location: s.job.location,
          employmentType: s.job.employmentType,
          jobType: s.job.jobType,
          salaryMin: s.job.salaryMin,
          salaryMax: s.job.salaryMax,
          salaryCurrency: s.job.salaryCurrency || 'USD',
          jobStatus: s.job.status,
          createdAt: s.job.createdAt.toISOString(),
          activityDate: s.savedAt.toISOString(),
          status: 'SAVED',
          statusCategory: 'saved' as const,
        }))

      const inProgressItems: TrackerItem[] = []
      const appliedItems: TrackerItem[] = []
      const interviewItems: TrackerItem[] = []
      const archivedItems: TrackerItem[] = []

      for (const app of applications) {
        if (!app.job) continue

        const baseItem: TrackerItem = {
          id: app.id,
          recordId: app.id,
          type: 'application' as const,
          jobId: app.job.id,
          title: app.job.title,
          company: app.job.company,
          location: app.job.location,
          employmentType: app.job.employmentType,
          jobType: app.job.jobType,
          salaryMin: app.job.salaryMin,
          salaryMax: app.job.salaryMax,
          salaryCurrency: app.job.salaryCurrency || 'USD',
          jobStatus: app.job.status,
          createdAt: app.job.createdAt.toISOString(),
          activityDate: app.appliedAt.toISOString(),
          updatedAt: app.updatedAt.toISOString(),
          status: app.status,
          statusCategory: 'applied',
          interviewsCount: app.interviews.length,
          interviews: app.interviews.map((iv) => ({
            id: iv.id,
            scheduledDate: iv.scheduledDate.toISOString(),
            status: iv.status,
            interviewType: iv.interviewType,
          })),
        }

        if (app.status === 'DRAFT') {
          inProgressItems.push({
            ...baseItem,
            statusCategory: 'inProgress',
          })
        } else if (app.status === 'SHORTLISTED' || app.interviews.length > 0) {
          interviewItems.push({
            ...baseItem,
            statusCategory: 'interview',
          })
        } else if (
          app.status === 'REJECTED' ||
          app.status === 'ACCEPTED' ||
          app.status === 'WITHDRAWN' ||
          app.job.status === 'CLOSED'
        ) {
          archivedItems.push({
            ...baseItem,
            statusCategory: 'archived',
          })
        } else {
          appliedItems.push({
            ...baseItem,
            statusCategory: 'applied',
          })
        }
      }

      initialData = {
        counts: {
          saved: savedItems.length,
          inProgress: inProgressItems.length,
          applied: appliedItems.length,
          interview: interviewItems.length,
          archived: archivedItems.length,
          total: savedItems.length + applications.length,
        },
        saved: savedItems,
        inProgress: inProgressItems,
        applied: appliedItems,
        interview: interviewItems,
        archived: archivedItems,
      }
    }
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-[#0A66C2] border-t-transparent" />
          <p className="mt-4 text-xs font-medium text-slate-500">Loading Job Tracker...</p>
        </div>
      }
    >
      <ApplicationsClient
        initialData={initialData}
        isAuthenticated={isAuthenticated}
      />
    </Suspense>
  )
}
