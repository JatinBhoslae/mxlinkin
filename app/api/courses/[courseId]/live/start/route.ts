import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
import { isLiveStreamingEnabled } from '@/lib/feature-flags'

interface RouteContext {
  params: Promise<{
    courseId: string
  }>
}

// POST /api/courses/[courseId]/live/start - Start live session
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

    // Verify user is course instructor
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
        { error: 'Only instructor can start live session' },
        { status: 403 }
      )
    }

    // Create live stream record
    const liveStream = await prisma.liveStream.create({
      data: {
        streamType: 'course',
        resourceId: courseId,
        broadcasterId: session.user.id,
        isActive: true
      }
    })

    return NextResponse.json({ 
      success: true,
      streamId: liveStream.id
    })
  } catch (error) {
    console.error('Failed to start live session:', error)
    return NextResponse.json(
      { error: 'Failed to start session' },
      { status: 500 }
    )
  }
}
