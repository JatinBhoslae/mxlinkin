import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/groups/[groupId] - group detail
export async function GET(_req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId },

      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        ownerId: true,
        visibility: true,
        deletedAt: true,
        owner: { select: { id: true, name: true, image: true } },
        _count: { select: { posts: true } }
      }
    })

    if (!group || group.deletedAt) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    const membership = userId
      ? await prisma.groupMember.findUnique({
          where: { groupId_userId: { groupId, userId } },
          select: { status: true, role: true }
        })
      : null;

    const counts = await prisma.groupMember.groupBy({
      by: ['status'],
      where: { groupId },
      _count: { _all: true }
    })

    const pendingCount = counts.find((c) => c.status === 'PENDING')?._count._all ?? 0
    const activeCount = counts.find((c) => c.status === 'ACTIVE')?._count._all ?? 0

    const isOwner = userId === group.ownerId
    const isAdmin = membership?.role === 'ADMIN'

    const pendingMembers = isOwner || isAdmin
      ? await prisma.groupMember.findMany({
          where: { groupId, status: 'PENDING' },

          select: {
            createdAt: true,
            user: { select: { id: true, name: true, email: true, image: true } }
          },
          orderBy: { createdAt: 'asc' }
        })
      : []

    const activeMembers = await prisma.groupMember.findMany({
      where: { groupId, status: 'ACTIVE' },
      select: {
        user: { select: { id: true, name: true, email: true, image: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 12
    })

    return NextResponse.json({
      id: group.id,
      name: group.name,
      description: group.description,
      createdAt: group.createdAt,
      owner: group.owner,
      memberCount: activeCount,
      pendingCount,
      postCount: group._count.posts,
      isMember: membership?.status === 'ACTIVE',
      isPending: membership?.status === 'PENDING',
      isOwner,
      isAdmin,
      visibility: group.visibility,
      pendingMembers: pendingMembers.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        image: m.user.image,
        requestedAt: m.createdAt
      })),
      members: activeMembers.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        image: m.user.image
      }))
    });
  } catch (error) {
    console.error('Group detail error:', error)
    return NextResponse.json(
        { error: 'Failed to load group' },
        { status: 500 }
    )
  }
}

// DELETE /api/groups/[groupId] - owner can delete
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ groupId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const group = await prisma.group.findUnique({ where: { id: groupId }, select: { ownerId: true } })
    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }
    if (group.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    await prisma.group.delete({ where: { id: groupId } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Group delete error:', error)
    return NextResponse.json(
        { error: 'Failed to delete group' },
        { status: 500 })
  }
}
