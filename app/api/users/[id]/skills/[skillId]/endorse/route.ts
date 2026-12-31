/**
 * POST /api/users/[id]/skills/[skillId]/endorse
 * Path alias — app uses /users/$userId/skills/$skillId/endorse,
 * web canonical path is /api/profile/[userId]/skills/[skillId]/endorse.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; skillId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const userId = session.user.id as string

  const { id: targetUserId, skillId } = await params

  if (userId === targetUserId) {
    return NextResponse.json({ error: 'Cannot endorse your own skills' }, { status: 400 })
  }

  const skill = await prisma.skill.findUnique({ where: { id: skillId } })
  if (!skill) {
    return NextResponse.json({ error: 'Skill not found' }, { status: 404 })
  }

  await prisma.skillEndorsement.upsert({
    where: { skillId_endorserId: { skillId, endorserId: userId } },
    update: {},
    create: { skillId, endorserId: userId },
  })

  const updatedSkill = await prisma.skill.findUnique({
    where: { id: skillId },
    include: { _count: { select: { endorsements: true } } },
  })

  return NextResponse.json(updatedSkill)
}
