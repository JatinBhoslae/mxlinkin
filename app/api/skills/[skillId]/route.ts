import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function DELETE(
  request: NextRequest,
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

    // Verify ownership
    const skill = await prisma.skill.findUnique({
      where: { id: skillId },
      include: {
        profile: {
          select: {
            user: {
              select: {
                id: true
              }
            }
          }
        }
      }
    })

    if (!skill) {
      return NextResponse.json(
        { error: 'Skill not found' },
        { status: 404 })
    }

    if (skill.profile.user.id !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    await prisma.skill.delete({
      where: { id: skillId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Skill deletion error:', error)
    return NextResponse.json(
        { error: 'Failed to delete skill' },
        { status: 500 })
  }
}
