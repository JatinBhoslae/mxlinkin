import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/groups/[groupId]/members/approve - approve a pending member (owner/admin only)
export async function POST(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params
    const { memberId } = await req.json()

    if (!memberId) {
      return NextResponse.json(
        { error: 'memberId required' },
        { status: 400 })
    }

    const approver = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } },
      select: { role: true, status: true }
    })

    if (!approver || approver.status !== 'ACTIVE' || (approver.role !== 'OWNER' && approver.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    const target = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: memberId } },
      select: { status: true, userId: true, role: true }
    })

    if (!target || target.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Member not pending' },
        { status: 400 })
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { name: true }
    });

    const updated = await prisma.groupMember.update({
      where: { groupId_userId: { groupId, userId: memberId } },

      data: { status: 'ACTIVE' },
      select: { userId: true, status: true, role: true }
    });

    // Create in-app notification for approved member
    await prisma.notification.create({
      data: {
        userId: memberId,
        type: 'GROUP_REQUEST_APPROVED',
        data: {
          groupId,
          groupName: group?.name || 'A group',
          approvedBy: session.user.name || session.user.email
        }
      }
    })

    const counts = await prisma.groupMember.groupBy({
      by: ['status'],
      where: { groupId },
      _count: { _all: true }
    })

    const pendingCount = counts.find((c) => c.status === 'PENDING')?._count._all ?? 0
    const activeCount = counts.find((c) => c.status === 'ACTIVE')?._count._all ?? 0

    return NextResponse.json({
      ok: true,
      member: updated,
      counts: { active: activeCount, pending: pendingCount }
    })
  } catch (error) {
    console.error('Approve member error:', error)
    return NextResponse.json(
        { error: 'Failed to approve member' },
        { status: 500 })
  }
}

// DELETE /api/groups/[groupId]/members/approve - deny a pending member (owner/admin only)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params
    const body = await req.json()
    const { memberId } = body

    if (!memberId) {
      return NextResponse.json(
        { error: 'memberId required' },
        { status: 400 }
      );
    }

    const approver = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } },
      select: { role: true, status: true }
    })

    if (!approver || approver.status !== 'ACTIVE' || (approver.role !== 'OWNER' && approver.role !== 'ADMIN')) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    const target = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: memberId } },
      select: { status: true, userId: true }
    })

    if (!target || target.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'Member not pending' },
        { status: 400 })
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { name: true }
    })

    await prisma.groupMember.delete({
      where: { groupId_userId: { groupId, userId: memberId } }
    })

    // Create in-app notification for denied member
    await prisma.notification.create({
      data: {
        userId: memberId,
        type: 'GROUP_REQUEST_DENIED',
        data: {
          groupId,
          groupName: group?.name || 'A group',
          deniedBy: session.user.name || session.user.email
        }
      }
    })

    const counts = await prisma.groupMember.groupBy({
      by: ['status'],
      where: { groupId },
      _count: { _all: true }
    })

    const pendingCount = counts.find((c) => c.status === 'PENDING')?._count._all ?? 0

    return NextResponse.json({
      ok: true,
      pendingCount
    })
  } catch (error) {
    console.error('Deny member error:', error)
    return NextResponse.json(
        { error: 'Failed to deny member' },
        { status: 500 })
  }
}
