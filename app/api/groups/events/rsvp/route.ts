import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { eventId } = await req.json()

    await prisma.$executeRaw`
      INSERT INTO "EventAttendee" ("eventId", "userId", "status")
      VALUES (${eventId}::uuid, ${session.user.id}::uuid, 'ATTENDING')
      ON CONFLICT ("eventId", "userId")
      DO UPDATE SET "status" = 'ATTENDING'
    `

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Event RSVP error:', error)
    return NextResponse.json(
        { error: 'Failed to RSVP' },
        { status: 500 })
  }
}
