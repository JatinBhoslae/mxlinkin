import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'
import { isLiveStreamingEnabled } from '@/lib/feature-flags'

interface RouteContext {
  params: Promise<{
    eventId: string
  }>
}

// POST /api/events/[eventId]/live/start - Start live stream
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
        { error: 'Only event organizer can start live stream' },
        { status: 403 }
      )
    }

    // Create live stream record
    const liveStream = await prisma.liveStream.create({
      data: {
        streamType: 'event',
        resourceId: eventId,
        broadcasterId: session.user.id,
        isActive: true
      }
    })

    // TODO: In production, integrate with streaming service (e.g., AWS IVS, Agora, Mux)

    return NextResponse.json({ 
      success: true,
      streamId: liveStream.id
    })
  } catch (error) {
    console.error('Failed to start live stream:', error)
    return NextResponse.json(
      { error: 'Failed to start stream' },
      { status: 500 }
    )
  }
}
