import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/groups/[groupId]/delete - soft delete group (owner only)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ownerId: true, deletedAt: true }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    if (group.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Only the group owner can delete this group' },
        { status: 403 })
    }

    if (group.deletedAt) {
      return NextResponse.json(
        { error: 'Group is already deleted' },
        { status: 400 })
    }

    // Soft delete
    await prisma.group.update({
      where: { id: groupId },
      data: { deletedAt: new Date() }
    })

    return NextResponse.json({
      ok: true,
      message: 'Group deleted successfully'
    })
  } catch (error) {
    console.error('Delete group error:', error)
    return NextResponse.json(
        { error: 'Failed to delete group' },
        { status: 500 })
  }
}

// POST /api/groups/[groupId]/restore - restore soft-deleted group (owner only)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ownerId: true, deletedAt: true }
    })

    if (!group) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 })
    }

    if (group.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: 'Only the group owner can restore this group' },
        { status: 403 })
    }

    if (!group.deletedAt) {
      return NextResponse.json(
        { error: 'Group is not deleted' },
        { status: 400 })
    }

    // Restore
    await prisma.group.update({
      where: { id: groupId },
      data: { deletedAt: null }
    })

    return NextResponse.json({
      ok: true,
      message: 'Group restored successfully'
    })
  } catch (error) {
    console.error('Restore group error:', error)
    return NextResponse.json(
        { error: 'Failed to restore group' },
        { status: 500 })
  }
}
