import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// DELETE /api/network/follow/[followeeId] - unfollow a user
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ followeeId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { followeeId } = await params

    const follow = await prisma.follow.findUnique({
      where: { followerId_followeeId: { followerId: session.user.id, followeeId } }
    })

    if (!follow) {
      return NextResponse.json(
        { error: 'Not following this user' },
        { status: 404 })
    }

    await prisma.follow.delete({
      where: { followerId_followeeId: { followerId: session.user.id, followeeId } }
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Unfollow error:', error)
    return NextResponse.json(
        { error: 'Failed to unfollow user' },
        { status: 500 })
  }
}
