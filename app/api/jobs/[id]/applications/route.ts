import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/jobs/[jobId]/applications - list applications for a job (for job poster)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: jobId } = await params

    // Verify job ownership
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { posterId: true }
    })

    if (!job || job.posterId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Get all applications for this job with applicant details
    const applications = await prisma.jobApplication.findMany({
      where: { jobId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: {
              select: {
                headline: true,
                location: true,
                bio: true
              }
            }
          }
        },
        job: {
          select: {
            id: true,
            title: true
          }
        }
      },
      orderBy: { appliedAt: 'desc' }
    });

    return NextResponse.json({ applications, total: applications.length })
  } catch (error) {
    console.error('Applications fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch applications' },
        { status: 500 })
  }
}
