import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/jobs/[jobId]/save - save or unsave a job
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { id: jobId } = await params
    const { save } = await req.json()

    const job = await prisma.job.findUnique({ where: { id: jobId }, select: { id: true } })
    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 })
    }

    if (save) {
      await prisma.savedJob.upsert({
        where: { jobId_userId: { jobId, userId: session.user.id } },
        create: { jobId, userId: session.user.id },
        update: {}
      })
      return NextResponse.json({ saved: true })
    } else {
      await prisma.savedJob.deleteMany({
        where: { jobId, userId: session.user.id }
      })
      return NextResponse.json({ saved: false })
    }
  } catch (error) {
    console.error('Job save error:', error)
    return NextResponse.json(
        { error: 'Failed to save job' },
        { status: 500 })
  }
}

// GET /api/jobs/[jobId]/save - check if job is saved
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ saved: false })
    }

    const { id: jobId } = await params
    const saved = await prisma.savedJob.findUnique({
      where: { jobId_userId: { jobId, userId: session.user.id } }
    })

    return NextResponse.json({ saved: !!saved })
  } catch (error) {
    console.error('Check saved job error:', error)
    return NextResponse.json({ saved: false })
  }
}
