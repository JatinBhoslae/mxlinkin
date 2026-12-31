import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/jobs/[jobId]/apply - apply to a job
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: jobId } = await params

    // Verify job exists and is open
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { id: true, title: true, posterId: true, status: true }
    })

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 })
    }

    if (job.status !== 'OPEN') {
      return NextResponse.json(
        { error: 'This job is no longer open' },
        { status: 400 })
    }

    // Prevent self-application
    if (job.posterId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot apply to own job posting' },
        { status: 400 })
    }

    // Check if already applied
    const existing = await prisma.jobApplication.findUnique({
      where: { jobId_userId: { jobId, userId: session.user.id } }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'You have already applied for this job', application: existing },
        { status: 400 }
      )
    }

    // Create application
    const application = await prisma.jobApplication.create({
      data: {
        jobId,
        userId: session.user.id,
        status: 'APPLIED'
      },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            company: true,
            posterId: true,
            poster: { select: { id: true, name: true, email: true } }
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            profile: { select: { headline: true, location: true } }
          }
        }
      }
    });

    // Create notification for job poster
    await prisma.notification.create({
      data: {
        userId: job.posterId,
        type: 'JOB_INVITE',
        data: {
          applicantId: session.user.id,
          applicantName: session.user.name,
          jobId: job.id,
          jobTitle: job.title,
          applicationId: application.id
        }
      }
    });

    return NextResponse.json(application, { status: 201 })
  } catch (error) {
    console.error('Job application error:', error)
    return NextResponse.json(
        { error: 'Failed to apply to job' },
        { status: 500 })
  }
}
