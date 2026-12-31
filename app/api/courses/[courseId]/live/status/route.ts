import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
import { isLiveStreamingEnabled } from '@/lib/feature-flags'

interface RouteContext {
  params: Promise<{
    courseId: string
  }>
}

// GET /api/courses/[courseId]/live/status - Check if course is currently live
export async function GET(req: Request, { params }: RouteContext) {
  try {
    if (!isLiveStreamingEnabled()) {
      return NextResponse.json({
        enabled: false,
        isLive: false,
        stream: null
      })
    }

    const { courseId } = await params
    
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check for active live stream
    const liveStream = await prisma.liveStream.findFirst({
      where: {
        resourceId: courseId,
        streamType: 'course',
        isActive: true
      },
      include: {
        broadcaster: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    })

    return NextResponse.json({
      isLive: !!liveStream,
      stream: liveStream,
      isInstructor: liveStream?.broadcasterId === session.user.id
    })
  } catch (error) {
    console.error('Failed to check stream status:', error)
    return NextResponse.json(
      { error: 'Failed to check status' },
      { status: 500 }
    )
  }
}
