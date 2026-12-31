/**
 * Stream Reactions and Analytics API
 * Endpoints for adding reactions and viewing stream analytics
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { LiveStreamingService } from '@/lib/live-streaming-service'

const streamingService = new LiveStreamingService()

/**
 * POST /api/streams/[id]/reactions - Add a reaction emoji during stream
 * Body:
 *   - emoji: string (👍, ❤️, 😂, 🔥, 👏, 🎉, ✨, 💯 allowed)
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

    if (!body.emoji) {
      return NextResponse.json(
        { error: 'Emoji is required' },
        { status: 400 }
      )
    }

    await streamingService.addReaction(
      streamId,
      session.user.id,
      body.emoji
    )

    return NextResponse.json({
      success: true,
      message: 'Reaction added'
    })
  } catch (error: any) {
    console.error('Failed to add reaction:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to add reaction' },
      { status: 400 }
    )
  }
}
