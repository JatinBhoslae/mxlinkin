import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
import { isLiveStreamingEnabled } from '@/lib/feature-flags'

interface RouteContext {
  params: Promise<{
    courseId: string
  }>
}

// POST /api/courses/[courseId]/live/stop - Stop live session
export async function POST(req: Request, { params }: RouteContext) {
  try {
    if (!isLiveStreamingEnabled()) {
      return NextResponse.json(
        { error: 'Live streaming is disabled' },
        { status: 503 }
      )
    }

    const { courseId } = await params
    
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    })

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      )
    }

    if (course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Only instructor can stop live session' },
        { status: 403 }
      )
    }

    // End the active live stream
    await prisma.liveStream.updateMany({
      where: { 
        resourceId: courseId,
        streamType: 'course',
        isActive: true
      },
      data: {
        isActive: false,
        endedAt: new Date()
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to stop live session:', error)
    return NextResponse.json(
      { error: 'Failed to stop session' },
      { status: 500 }
    )
  }
}
