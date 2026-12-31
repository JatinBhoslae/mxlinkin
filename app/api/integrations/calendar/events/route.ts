import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { createCalendarEvent } from '@/lib/integrations/calendar'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { provider, event } = await req.json()

    const result = await createCalendarEvent(session.user.id, provider, {
      title: event.title,
      description: event.description,
      startTime: new Date(event.startTime),
      endTime: new Date(event.endTime),
      attendees: event.attendees,
      location: event.location
    })

    return NextResponse.json({ success: true, eventId: result.id })
  } catch (error) {
    console.error('Calendar event creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create event' },
        { status: 500 })
  }
}
