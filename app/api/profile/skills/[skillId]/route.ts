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
