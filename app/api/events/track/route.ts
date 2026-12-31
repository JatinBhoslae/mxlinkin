import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { trackEvent } from '@/lib/analytics-events'

export async function POST(req: NextRequest) {
  const session = await auth()
  
  try {
    const event = await req.json()
    
    await trackEvent({
      userId: session?.user?.id,
      sessionId: event.sessionId,
      eventType: event.eventType,
      eventName: event.eventName,
      properties: event.properties
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Event tracking error:', error)
    return NextResponse.json(
        { error: 'Failed to track event' },
        { status: 500 })
  }
}
