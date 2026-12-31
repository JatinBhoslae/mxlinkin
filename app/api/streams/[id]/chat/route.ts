/**
 * Stream Chat API
 * Endpoints for sending messages, reactions, and managing chat during streams
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { LiveStreamingService } from '@/lib/live-streaming-service'

const streamingService = new LiveStreamingService()

/**
 * POST /api/streams/[id]/chat - Send a message during stream
 * Body:
 *   - message: string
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

    if (!body.message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    const message = await streamingService.sendChatMessage(
      streamId,
      session.user.id,
      body.message
    )

    return NextResponse.json({
      success: true,
      data: message
    }, { status: 201 })
  } catch (error: any) {
    console.error('Failed to send message:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to send message' },
      { status: 400 }
    )
  }
}

/**
 * GET /api/streams/[id]/chat - Get stream messages
 * Query params:
 *   - limit?: number (default 50)
 *   - offset?: number (default 0)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const streamId = id
    const { searchParams } = new URL(request.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200)
    const offset = parseInt(searchParams.get('offset') || '0')

    const messages = await streamingService.getStreamMessages(streamId, limit, offset)

    return NextResponse.json({
      success: true,
      data: messages,
      count: messages.length
    })
  } catch (error) {
    console.error('Failed to fetch messages:', error)
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    )
  }
}
