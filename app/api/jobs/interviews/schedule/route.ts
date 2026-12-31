// Interview Scheduling - Calendar-based interview scheduling
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { applicationId, candidateId, scheduledAt, location, notes, action, slotId, status } =
      await req.json()

    // Create interview slot
    if (!action || action === 'CREATE') {
      if (!applicationId || !candidateId || !scheduledAt) {
        return NextResponse.json(
        { error: 'ApplicationId, candidateId, and scheduledAt required' },
        { status: 400 }
      )
      }

      // Verify user can schedule interviews
      const application = await prisma.jobApplication.findUnique({
        where: { id: applicationId },
        include: { job: true }
      })

      if (!application || application.job.posterId !== session.user.id) {
        return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 })
      }

      const interview = await prisma.interview.create({
        data: {
          applicationId,
          candidateId,
          recruiterId: session.user.id,
          scheduledDate: new Date(scheduledAt),
          location: location || 'VIRTUAL',
          notes: notes || null,
          status: 'SCHEDULED'
        }
      })

      return NextResponse.json({ interview })
    }

    // Update interview status
    if (action === 'UPDATE_STATUS') {
      if (!slotId || !status) {
        return NextResponse.json(
        { error: 'Slot ID and status required' },
        { status: 400 }
      )
      }

      const interview = await prisma.interview.update({
        where: { id: slotId },
        data: { status }
      })

      return NextResponse.json({ interview })
    }

    return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 })
  } catch (err) {
    console.error('Failed to process interview:', err)
    return NextResponse.json(
        { error: 'Failed to process interview' },
        { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const applicationId = searchParams.get('applicationId')
    const recruiterId = searchParams.get('recruiterId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const where: any = {}

    if (applicationId) {
      where.applicationId = applicationId
    } else if (recruiterId) {
      where.recruiterId = recruiterId
    } else {
      where.recruiterId = session.user.id
    }

    if (startDate && endDate) {
      where.scheduledAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      }
    }

    const interviews = await prisma.interview.findMany({
      where,
      include: {
        application: {
          include: {
            job: true,
            user: { select: { id: true, name: true, image: true } }
          }
        }
      },

      orderBy: { scheduledDate: 'asc' }
    })

    return NextResponse.json({ interviews })
  } catch (err) {
    console.error('Failed to fetch interviews:', err)
    return NextResponse.json(
        { error: 'Failed to fetch interviews' },
        { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { interviewId, scheduledAt, location, notes, status } = await req.json()

    if (!interviewId) {
      return NextResponse.json(
        { error: 'Interview ID required' },
        { status: 400 })
    }

    const interview = await prisma.interview.update({
      where: { id: interviewId },

      data: {
        ...(scheduledAt && { scheduledDate: new Date(scheduledAt) }),
        ...(notes && { notes }),
        ...(status && { status })
      }
    })

    return NextResponse.json({ interview })
  } catch (err) {
    console.error('Failed to update interview:', err)
    return NextResponse.json(
        { error: 'Failed to update interview' },
        { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const interviewId = searchParams.get('id')

    if (!interviewId) {
      return NextResponse.json(
        { error: 'Interview ID required' },
        { status: 400 })
    }

    await prisma.interview.delete({
      where: { id: interviewId }
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Failed to delete interview:', err)
    return NextResponse.json(
        { error: 'Failed to delete interview' },
        { status: 500 })
  }
}
