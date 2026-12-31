import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(_req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const [activeJobs, totalApplicants, newApplicantsThisWeek, interviewsScheduled, offersExtended, acceptedApplications] =
    await Promise.all([
      prisma.job.count({ where: { posterId: userId, status: 'OPEN' } }),
      prisma.jobApplication.count({ where: { job: { posterId: userId } } }),
      prisma.jobApplication.count({ where: { job: { posterId: userId }, appliedAt: { gte: weekAgo } } }),
      prisma.jobApplication.count({ where: { job: { posterId: userId }, status: 'SHORTLISTED' } }),
      prisma.jobApplication.count({ where: { job: { posterId: userId }, status: 'ACCEPTED' } }),
      prisma.jobApplication.findMany({
        where: { job: { posterId: userId }, status: 'ACCEPTED' },
        select: { appliedAt: true, updatedAt: true },
        take: 200,
      }),
    ])

  const avgTimeToHire = acceptedApplications.length === 0
    ? 0
    : acceptedApplications.reduce((sum, item) => {
        const applied = item.appliedAt?.getTime() ?? item.updatedAt.getTime()
        const updated = item.updatedAt.getTime()
        const days = Math.max(0, (updated - applied) / (1000 * 60 * 60 * 24))
        return sum + days
      }, 0) / acceptedApplications.length

  return NextResponse.json({
    activeJobs,
    totalApplicants,
    newApplicantsThisWeek,
    interviewsScheduled,
    offersExtended,
    hiresMade: offersExtended,
    avgTimeToHire,
  })
}
