import { auth } from '@/lib/api-auth'
import { NextResponse } from 'next/server'
import { isLiveStreamingEnabled } from '@/lib/feature-flags'
import { getSocketServerInstance } from '@/lib/socket'
import { streamAnalytics } from '@/lib/stream-analytics'

interface RouteContext {
  params: Promise<{
    courseId: string
  }>
}

// POST /api/courses/[courseId]/live/chat - Send chat message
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

    const { message } = await req.json()

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    const chatMessage = {
      id: `msg-${Date.now()}-${session.user.id}`,
      streamId: courseId,
      streamType: 'course',
      userId: session.user.id,
      userName: session.user.name || 'MXLinkin Member',
      message: message.trim(),
      timestamp: new Date().toISOString(),
    }

    await streamAnalytics.trackChatMessage(courseId, session.user.id)

    const io = getSocketServerInstance()
    const broadcasted = io != null
    if (io) {
      io.to(`stream:${courseId}`).emit('chat-message', chatMessage)
    }
    
    return NextResponse.json({ 
      success: true,
      messageId: chatMessage.id,
      broadcasted,
    })
  } catch (error) {
    console.error('Failed to send chat message:', error)
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    )
  }
}
