import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/profile/[userId]/skills/[skillId]/endorse - endorse a skill
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string; skillId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    if (session.user.id === (await params).userId) {
      return NextResponse.json(
        { error: 'Cannot endorse your own skills' },
        { status: 400 })
    }

    const { skillId } = await params

    const skill = await prisma.skill.findUnique({
      where: { id: skillId }
    })

    if (!skill) {
      return NextResponse.json(
        { error: 'Skill not found' },
        { status: 404 })
    }

    await prisma.skillEndorsement.upsert({
      where: { skillId_endorserId: { skillId, endorserId: session.user.id } },
      update: {}, // Already endorsed
      create: {
        skillId,
        endorserId: session.user.id
      }
    });

    const updatedSkill = await prisma.skill.findUnique({
      where: { id: skillId },

      include: {
        _count: { select: { endorsements: true } }
      }
    });

    return NextResponse.json(updatedSkill);
  } catch (error) {
    console.error('Endorse skill error:', error);
    return NextResponse.json(
      { error: 'Failed to endorse skill' },
      { status: 500 }
    );
  }
}

// DELETE /api/profile/[userId]/skills/[skillId]/endorse - remove endorsement
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string; skillId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { skillId } = await params

    const endorsement = await prisma.skillEndorsement.findUnique({
      where: { skillId_endorserId: { skillId, endorserId: session.user.id } }
    })

    if (!endorsement) {
      return NextResponse.json(
        { error: 'Endorsement not found' },
        { status: 404 })
    }

    await prisma.skillEndorsement.delete({
      where: { skillId_endorserId: { skillId, endorserId: session.user.id } }
    })

    const updatedSkill = await prisma.skill.findUnique({
      where: { id: skillId },
      include: {
        _count: { select: { endorsements: true } }
      }
    });

    return NextResponse.json(updatedSkill);
  } catch (error) {
    console.error('Remove endorsement error:', error);
    return NextResponse.json(
      { error: 'Failed to remove endorsement' },
      { status: 500 }
    );
  }
}
