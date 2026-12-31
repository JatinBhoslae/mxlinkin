import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/jobs/alerts - create job alert
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { title, keywords, location, jobType, frequency } = await req.json()

    if (!title) {
      return NextResponse.json(
        { error: 'Alert title is required' },
        { status: 400 })
    }

    const alert = await prisma.jobAlert.create({
      data: {
        userId: session.user.id,
        title,
        keywords: keywords || [],
        location: location || null,
        jobType: jobType || null,
        frequency: frequency || 'WEEKLY',
        active: true
      }
    })

    return NextResponse.json(alert, { status: 201 })
  } catch (error) {
    console.error('Create job alert error:', error)
    return NextResponse.json(
        { error: 'Failed to create alert' },
        { status: 500 })
  }
}

// GET /api/jobs/alerts - get user's job alerts
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const alerts = await prisma.jobAlert.findMany({
      where: { userId: session.user.id },

      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(alerts)
  } catch (error) {
    console.error('Get job alerts error:', error)
    return NextResponse.json(
        { error: 'Failed to load alerts' },
        { status: 500 })
  }
}

// PUT /api/jobs/alerts/[alertId] - update job alert
export async function PUT(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { alertId, title, keywords, location, jobType, frequency, active } = await req.json()

    const alert = await prisma.jobAlert.findUnique({ where: { id: alertId } })
    if (!alert || alert.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not found or unauthorized' },
        { status: 404 })
    }

    const updated = await prisma.jobAlert.update({
      where: { id: alertId },
      data: {
        title: title ?? alert.title,
        location: location ?? alert.location,
        jobType: jobType ?? alert.jobType,
        frequency: frequency ?? alert.frequency,
        active: active !== undefined ? active : alert.active
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update job alert error:', error)
    return NextResponse.json(
        { error: 'Failed to update alert' },
        { status: 500 })
  }
}

// DELETE /api/jobs/alerts/[alertId] - delete job alert
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const alertId = searchParams.get('id')

    if (!alertId) {
      return NextResponse.json(
        { error: 'Alert ID required' },
        { status: 400 })
    }

    const alert = await prisma.jobAlert.findUnique({ where: { id: alertId } })
    if (!alert || alert.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not found or unauthorized' },
        { status: 404 })
    }

    await prisma.jobAlert.delete({ where: { id: alertId } })

    return NextResponse.json({ deleted: true })
  } catch (error) {
    console.error('Delete job alert error:', error)
    return NextResponse.json(
        { error: 'Failed to delete alert' },
        { status: 500 })
  }
}
