import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/groups/[groupId]/join - join group
export async function POST(_req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const group = await prisma.group.findUnique({ where: { id: groupId }, select: { id: true, visibility: true } })
    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    const existing = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } }
    })
    if (existing) {
      return NextResponse.json({ status: existing.status }, { status: 200 })
    }

    const isPrivate = group.visibility === 'PRIVATE'
    await prisma.groupMember.create({
      data: {
        groupId,
        userId: session.user.id,
        status: isPrivate ? 'PENDING' : 'ACTIVE',
        role: 'MEMBER'
      }
    })
    return NextResponse.json({ success: true, status: isPrivate ? 'PENDING' : 'ACTIVE' },
  { status: 201 })
  } catch (error) {
    console.error('Group join error:', error)
    return NextResponse.json(
        { error: 'Failed to join group' },
        { status: 500 })
  }
}
