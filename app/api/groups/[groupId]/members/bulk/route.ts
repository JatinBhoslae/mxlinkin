import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/groups/[groupId]/members/bulk - bulk approve/deny pending members
export async function POST(req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params
    const body = await req.json()
    const { action, memberIds } = body

    if (!['approve', 'deny'].includes(action) || !Array.isArray(memberIds) || memberIds.length === 0) {
      return NextResponse.json(
        { error: 'Invalid request' },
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

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { name: true }
    })

    if (action === 'approve') {
      await prisma.groupMember.updateMany({
        where: {
          groupId,
          userId: { in: memberIds },
          status: 'PENDING'
        },
        data: { status: 'ACTIVE' }
      })

      // Create notifications
      for (const memberId of memberIds) {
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
      }
    } else {
      await prisma.groupMember.deleteMany({
        where: {
          groupId,
          userId: { in: memberIds },
          status: 'PENDING'
        }
      })

      // Create notifications
      for (const memberId of memberIds) {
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
      }
    }

    const counts = await prisma.groupMember.groupBy({
      by: ['status'],
      where: { groupId },
      _count: { _all: true }
    })

    const pendingCount = counts.find((c) => c.status === 'PENDING')?._count._all ?? 0
    const activeCount = counts.find((c) => c.status === 'ACTIVE')?._count._all ?? 0

    return NextResponse.json({
      ok: true,
      action,
      processed: memberIds.length,
      counts: { active: activeCount, pending: pendingCount }
    })
  } catch (error) {
    console.error('Bulk action error:', error)
    return NextResponse.json(
        { error: 'Failed to process bulk action' },
        { status: 500 })
  }
}
