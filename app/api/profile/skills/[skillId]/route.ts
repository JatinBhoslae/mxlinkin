// QA remediation: recognized skills, duplicate handling and persistence.
import { knownSkill } from '@/lib/profile-catalog'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// DELETE /api/profile/skills/[skillId] - delete skill
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ skillId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { skillId } = await params

    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
      select: { profileId: true }
    })

    if (!skill) {
      return NextResponse.json(
        { error: 'Skill not found' },
        { status: 404 })
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id }
    })

    if (skill.profileId !== profile?.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    await prisma.skill.delete({
      where: { id: skillId }
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Delete skill error:', error)
    return NextResponse.json(
        { error: 'Failed to delete skill' },
        { status: 500 })
  }
}

// QA remediation (PATCH): recognized skills, duplicate handling and persistence.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ skillId: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { skillId } = await params
  const body = await req.json().catch(() => null)
  const name = knownSkill(body?.name)
  if (!name) return NextResponse.json({ error: 'Invalid skill name' }, { status: 400 })
  const skill = await prisma.skill.findFirst({ where: { id: skillId, profile: { userId: session.user.id } }, include: { _count: { select: { endorsements: true } } } })
  if (!skill) return NextResponse.json({ error: 'Skill not found' }, { status: 404 })
  if (skill._count.endorsements && skill.name.toLowerCase() !== name.toLowerCase()) return NextResponse.json({ error: 'Add a new skill instead of renaming an endorsed skill.' }, { status: 400 })
  const duplicate = await prisma.skill.findFirst({ where: { profileId: skill.profileId, id: { not: skillId }, name: { equals: name, mode: 'insensitive' } } })
  if (duplicate) return NextResponse.json({ error: 'Skill already exists' }, { status: 409 })
  return NextResponse.json(await prisma.skill.update({ where: { id: skillId }, data: { name: name } }))
}
