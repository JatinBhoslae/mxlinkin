import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const userId = session.user.id
    const { searchParams } = new URL(req.url)
    const requestedCategory = searchParams.get('category') || searchParams.get('type') || 'all'

    // 1. Fetch saved jobs for the authenticated user
    // 2. Fetch job applications for the authenticated user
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
              poster: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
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
              poster: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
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

    // Format saved items
    const savedItems = savedJobs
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

    // Format applications into In Progress, Applied, Interview, and Archived
    const inProgressItems: Array<Record<string, unknown>> = []
    const appliedItems: Array<Record<string, unknown>> = []
    const interviewItems: Array<Record<string, unknown>> = []
    const archivedItems: Array<Record<string, unknown>> = []

    for (const app of applications) {
      if (!app.job) continue

      const baseItem = {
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
          statusCategory: 'inProgress' as const,
        })
      } else if (app.status === 'SHORTLISTED' || app.interviews.length > 0) {
        interviewItems.push({
          ...baseItem,
          statusCategory: 'interview' as const,
        })
      } else if (
        app.status === 'REJECTED' ||
        app.status === 'ACCEPTED' ||
        app.status === 'WITHDRAWN' ||
        app.job.status === 'CLOSED'
      ) {
        archivedItems.push({
          ...baseItem,
          statusCategory: 'archived' as const,
        })
      } else {
        // APPLIED, REVIEWED, etc.
        appliedItems.push({
          ...baseItem,
          statusCategory: 'applied' as const,
        })
      }
    }

    const counts = {
      saved: savedItems.length,
      inProgress: inProgressItems.length,
      applied: appliedItems.length,
      interview: interviewItems.length,
      archived: archivedItems.length,
      total: savedItems.length + applications.length,
    }

    // Determine items for requested category
    let activeList: Array<Record<string, unknown>> = []
    if (requestedCategory === 'saved') activeList = savedItems
    else if (requestedCategory === 'inProgress') activeList = inProgressItems
    else if (requestedCategory === 'applied') activeList = appliedItems
    else if (requestedCategory === 'interview') activeList = interviewItems
    else if (requestedCategory === 'archived') activeList = archivedItems
    else {
      // Default to all combined or saved
      activeList = [...savedItems, ...appliedItems, ...interviewItems, ...inProgressItems, ...archivedItems]
    }

    return NextResponse.json({
      counts,
      saved: savedItems,
      inProgress: inProgressItems,
      applied: appliedItems,
      interview: interviewItems,
      archived: archivedItems,
      items: activeList,
    })
  } catch (error) {
    console.error('Job tracker applications fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch job tracking records' },
      { status: 500 }
    )
  }
}
