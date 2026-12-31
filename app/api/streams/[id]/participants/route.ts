/**
 * Stream Participants API
 * Endpoints for joining streams, managing participants, and viewing participant list
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { LiveStreamingService, StreamQuality } from '@/lib/live-streaming-service'

const streamingService = new LiveStreamingService()

/**
 * POST /api/streams/[id]/join - Join a live stream
 * Body:
 *   - quality?: StreamQuality (AUDIO_ONLY | MOBILE | SD | HD | FULL_HD)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const streamId = id
    const body = await request.json()
    const quality = body.quality || StreamQuality.HD

    const participant = await streamingService.joinStream(
      streamId,
      session.user.id,
      quality
    )

    return NextResponse.json({
      success: true,
      data: participant
    }, { status: 201 })
  } catch (error: any) {
    console.error('Failed to join stream:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to join stream' },
      { status: 400 }
    )
  }
}

/**
 * DELETE /api/streams/[id]/join - Leave a live stream
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const streamId = id

    await streamingService.leaveStream(streamId, session.user.id)

    return NextResponse.json({
      success: true,
      message: 'Left stream'
    })
  } catch (error) {
    console.error('Failed to leave stream:', error)
    return NextResponse.json(
      { error: 'Failed to leave stream' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/streams/[id]/participants - Get current participants
 * Query params:
 *   - limit?: number
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const streamId = id
    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 1000)

    const participants = await streamingService.getStreamParticipants(streamId, limit)

    return NextResponse.json({
      success: true,
      data: participants,
      count: participants.length
    })
  } catch (error) {
    console.error('Failed to get participants:', error)
    return NextResponse.json(
      { error: 'Failed to get participants' },
      { status: 500 }
    )
  }
}
