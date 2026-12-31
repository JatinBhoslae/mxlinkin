import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
import { isLiveStreamingEnabled } from '@/lib/feature-flags'

interface RouteContext {
  params: Promise<{
    eventId: string
  }>
}

// POST /api/events/[eventId]/live/stop - Stop live stream
export async function POST(req: Request, { params }: RouteContext) {
  try {
    if (!isLiveStreamingEnabled()) {
      return NextResponse.json(
        { error: 'Live streaming is disabled' },
        { status: 503 }
      )
    }

    const { eventId } = await params
    
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Verify user is event organizer
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { organizerId: true }
    })

    if (!event) {
      return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 }
      )
    }

    if (event.organizerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Only event organizer can stop live stream' },
        { status: 403 }
      )
    }

    // End the active live stream
    await prisma.liveStream.updateMany({
      where: { 
        resourceId: eventId,
        streamType: 'event',
        isActive: true
      },
      data: {
        isActive: false,
        endedAt: new Date()
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to stop live stream:', error)
    return NextResponse.json(
      { error: 'Failed to stop stream' },
      { status: 500 }
    )
  }
}
