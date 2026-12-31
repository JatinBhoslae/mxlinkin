import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/jobs/saved - get user's saved jobs
// QA remediation (GET): saved items retrieval and removal.
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const limit = parseInt(req.nextUrl.searchParams.get('limit') || '20')
    const offset = parseInt(req.nextUrl.searchParams.get('offset') || '0')

    const [savedJobs, total] = await Promise.all([
      prisma.savedJob.findMany({
        where: { userId: session.user.id },

        select: {
          id: true,
          savedAt: true,
          job: {
            select: {
              id: true,
              title: true,
              company: true,
              location: true,
              employmentType: true,
              jobType: true,
              description: true,
              createdAt: true,
              poster: { select: { id: true, name: true, image: true } }
            }
          }
        },

        orderBy: { savedAt: 'desc' },
        skip: offset,
        take: limit
      }),
      prisma.savedJob.count({ where: { userId: session.user.id } }),
    ])

    return NextResponse.json({
      jobs: savedJobs.map((s) => ({ ...s.job, savedAt: s.savedAt })),
      total,
      limit,
      offset
    })
  } catch (error) {
    console.error('Saved jobs error:', error)
    return NextResponse.json(
        { error: 'Failed to load saved jobs' },
        { status: 500 })
  }
}
