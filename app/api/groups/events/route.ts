import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const groupId = searchParams.get('groupId')

  if (!groupId) {
    return NextResponse.json(
        { error: 'Group ID required' },
        { status: 400 })
  }

  try {
    const events = await prisma.$queryRaw<any[]>`
      SELECT * FROM "GroupEvent"
      WHERE "groupId" = ${groupId}::uuid
      AND "startTime" > NOW()
      ORDER BY "startTime" ASC
    `

    return NextResponse.json(events)
  } catch (error) {
    console.error('Group events fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch events' },
        { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { groupId, title, description, startTime, endTime, location, isVirtual, meetingUrl } = await req.json()

    // Verify user is group admin
    const membership = await prisma.groupMember.findFirst({
      where: {
        groupId,
        userId: session.user.id,
        role: 'ADMIN'
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 })
    }

    const event = await prisma.$queryRaw<any[]>`
      INSERT INTO "GroupEvent" ("groupId", "title", "description", "startTime", "endTime", "location", "isVirtual", "meetingUrl", "createdBy")
      VALUES (${groupId}::uuid, ${title}, ${description}, ${startTime}, ${endTime}, ${location || null}, ${isVirtual}, ${meetingUrl || null}, ${session.user.id}::uuid)
      RETURNING *
    `

    return NextResponse.json(event[0])
  } catch (error) {
    console.error('Event creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create event' },
        { status: 500 })
  }
}
