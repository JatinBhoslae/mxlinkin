import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/groups/[groupId]/leave - leave group
export async function POST(_req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const membership = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'Not a member' },
        { status: 400 })
    }

    await prisma.groupMember.delete({ where: { id: membership.id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Group leave error:', error)
    return NextResponse.json(
        { error: 'Failed to leave group' },
        { status: 500 })
  }
}
