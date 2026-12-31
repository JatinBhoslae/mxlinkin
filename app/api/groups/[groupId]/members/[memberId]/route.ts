import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/groups/[groupId]/members/[memberId]/role - change member role (owner only)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string; memberId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId, memberId } = await params
    const body = await req.json()
    const { role } = body

    if (!['MEMBER', 'ADMIN', 'OWNER'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role' },
        { status: 400 })
    }

    // Only owner can change roles
    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ownerId: true }
    })

    if (!group || group.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    // Cannot demote owner
    const target = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: memberId } },
      select: { role: true }
    })

    if (!target) {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 })
    }

    if (target.role === 'OWNER') {
      return NextResponse.json(
        { error: 'Cannot change owner role' },
        { status: 400 })
    }

    const updated = await prisma.groupMember.update({
      where: { groupId_userId: { groupId, userId: memberId } },

      data: { role },
      select: { userId: true, role: true, status: true }
    });

    return NextResponse.json({
      ok: true,
      member: updated
    })
  } catch (error) {
    console.error('Change role error:', error)
    return NextResponse.json(
        { error: 'Failed to change member role' },
        { status: 500 })
  }
}

// DELETE /api/groups/[groupId]/members/[memberId] - remove member (owner/admin only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string; memberId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId, memberId } = await params

    const requester = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } },
      select: { role: true, status: true }
    })

    if (!requester || requester.status !== 'ACTIVE' || (requester.role !== 'OWNER' && requester.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    const target = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: memberId } },
      select: { role: true }
    })

    if (!target) {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 })
    }

    // Admin cannot remove owner
    if (target.role === 'OWNER' && requester.role !== 'OWNER') {
      return NextResponse.json(
        { error: 'Cannot remove owner' },
        { status: 403 })
    }

    // Owner cannot remove self
    if (session.user.id === memberId && target.role === 'OWNER') {
      return NextResponse.json(
        { error: 'Cannot remove yourself' },
        { status: 400 })
    }

    await prisma.groupMember.delete({
      where: { groupId_userId: { groupId, userId: memberId } }
    })

    return NextResponse.json({
      ok: true
    })
  } catch (error) {
    console.error('Remove member error:', error)
    return NextResponse.json(
        { error: 'Failed to remove member' },
        { status: 500 })
  }
}
