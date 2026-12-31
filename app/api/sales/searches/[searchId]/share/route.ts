import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import type { Prisma } from '@prisma/client'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const currentUserId = session.user.id

  const { searchId } = await params
  const body = await req.json().catch(() => ({}))
  const { teamId, recipientUserIds, namePrefix } = body || {}

  if (!teamId) {
    return NextResponse.json({ error: 'teamId is required' }, { status: 400 })
  }

  const existing = await prisma.salesSearch.findUnique({ where: { id: searchId } })
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Search not found' }, { status: 404 })
  }

  const membership = await prisma.teamMember.findFirst({
    where: { teamId, userId: currentUserId },
    include: {
      team: {
        include: {
          members: {
            select: { userId: true },
          },
        },
      },
    },
  })

  if (!membership) {
    return NextResponse.json({ error: 'Unauthorized for team' }, { status: 403 })
  }

  const allowedTeamUserIds = membership.team.members
    .map((member) => member.userId)
    .filter((userId) => userId !== currentUserId)

  const targetUserIds = Array.isArray(recipientUserIds) && recipientUserIds.length > 0
    ? recipientUserIds.filter((userId: string) => allowedTeamUserIds.includes(userId))
    : allowedTeamUserIds

  if (targetUserIds.length === 0) {
    return NextResponse.json({ success: true, sharedCount: 0, results: [] })
  }

  const baseName = typeof namePrefix === 'string' ? `${namePrefix}${existing.name}` : `[Shared] ${existing.name}`

  const created = await Promise.all(
    targetUserIds.map(async (recipientUserId: string) => {
      const copied = await prisma.salesSearch.create({
        data: {
          userId: recipientUserId,
          name: baseName,
          filters: (existing.filters || {}) as Prisma.InputJsonValue,
        },
      })

      return {
        recipientUserId,
        searchId: copied.id,
        status: 'created',
      }
    })
  )

  return NextResponse.json({
    success: true,
    sharedCount: created.length,
    results: created,
  })
}
