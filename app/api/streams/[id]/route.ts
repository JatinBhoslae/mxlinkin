/**
 * Stream Control API
 * Endpoints for starting, ending, and joining streams
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { LiveStreamingService, StreamQuality } from '@/lib/live-streaming-service'

const streamingService = new LiveStreamingService()

/**
 * POST /api/streams/[id]/start - Start a live stream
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
    const pathname = request.nextUrl.pathname

    // GET /api/streams/[id] - Get stream details
    if (request.method === 'GET') {
      const stream = await streamingService.getStreamDetails(streamId)

      if (!stream) {
        return NextResponse.json(
          { error: 'Stream not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        data: stream
      })
    }

    // POST /api/streams/[id]/start - Start stream
    if (pathname.endsWith('/start')) {
      const stream = await streamingService.startStream(streamId, session.user.id)

      return NextResponse.json({
        success: true,
        data: stream
      })
    }

    // POST /api/streams/[id]/end - End stream
    if (pathname.endsWith('/end')) {
      const stream = await streamingService.endStream(streamId, session.user.id)

      return NextResponse.json({
        success: true,
        data: stream
      })
    }

    return NextResponse.json({ error: 'Invalid endpoint' }, { status: 400 })
  } catch (error: any) {
    console.error('Failed to control stream:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to control stream' },
      { status: error.message?.includes('Unauthorized') ? 403 : 500 }
    )
  }
}
