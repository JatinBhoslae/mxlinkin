import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

// GET /api/events/me - returns events the current user has created or RSVPed to
export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'all' // 'created' | 'attending' | 'all'
  const userId = session.user.id

  const organizerSelect = {
    select: {
      id: true,
      name: true,
      image: true,
      profile: {
        select: {
          photoUrl: true,
          headline: true,
        },
      },
    },
  }

  const [createdEvents, attendingRecords] = await Promise.all([
    type === 'attending'
      ? Promise.resolve([])
      : prisma.event.findMany({
          where: { organizerId: userId },
          orderBy: { startTime: 'asc' },
          include: {
            organizer: organizerSelect,
            _count: { select: { attendees: true } },
          },
        }),
    type === 'created'
      ? Promise.resolve([])
      : prisma.eventAttendee.findMany({
          where: { userId },
          include: {
            event: {
              include: {
                organizer: organizerSelect,
                _count: { select: { attendees: true } },
              },
            },
          },
          orderBy: { event: { startTime: 'asc' } },
        }),
  ])

  const attendingEvents = attendingRecords.map((r) => ({
    ...r.event,
    organizer: r.event.organizer
      ? {
          id: r.event.organizer.id,
          name: r.event.organizer.name,
          image: r.event.organizer.image || r.event.organizer.profile?.photoUrl || null,
        }
      : null,
    rsvpStatus: r.status,
    isOrganizer: false,
  }))

  const created = createdEvents.map((e) => ({
    ...e,
    organizer: e.organizer
      ? {
          id: e.organizer.id,
          name: e.organizer.name,
          image: e.organizer.image || e.organizer.profile?.photoUrl || null,
        }
      : null,
    isOrganizer: true,
    rsvpStatus: 'GOING',
  }))

  // Deduplicate in case user RSVPed to their own event
  const seen = new Set<string>()
  const events = [...created, ...attendingEvents].filter((e) => {
    if (seen.has(e.id)) return false
    seen.add(e.id)
    return true
  })

  return NextResponse.json({ events })
}
