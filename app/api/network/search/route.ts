import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/network/search - search for people
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const userId = session.user.id
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim()
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100)
    const offset = parseInt(searchParams.get('offset') || '0', 10)

    if (!q || q.length < 2) {
      return NextResponse.json(
        { error: 'Query must be at least 2 characters' },
        { status: 400 })
    }

    // Search users by name or email
    const users = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: userId } }, // Exclude self
          {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } }
            ]
          }
        ]
      },

      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        profile: { select: { headline: true, location: true } }
      },
      take: limit,
      skip: offset
    });

    // Get connection status for each user
    const userIds = users.map((u) => u.id);
    const connections = await prisma.connection.findMany({
      where: {
        OR: [
          { fromUserId: userId, toUserId: { in: userIds } },
          { fromUserId: { in: userIds }, toUserId: userId }
        ]
      }
    });
    const connectionMap = connections.reduce(
      (acc, conn) => {
        const otherUserId = conn.fromUserId === userId ? conn.toUserId : conn.fromUserId
        acc[otherUserId] = conn.status
        return acc
      }, {} as Record<string, string>
    );

    // Get follow status
    const follows = await prisma.follow.findMany({
      where: {
        followerId: userId,
        followeeId: { in: userIds }
      }
    })

    const followSet = new Set(follows.map((f) => f.followeeId))

    const mapped = users.map((u) => ({
      ...u,
      connectionStatus: connectionMap[u.id] || null,
      isFollowing: followSet.has(u.id)
    }))

    const total = await prisma.user.count({
      where: {
        AND: [
          { id: { not: session.user.id } },
          {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } }
            ]
          }
        ]
      }
    })

    return NextResponse.json({ users: mapped, total, limit, offset })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
        { error: 'Failed to search users' },
        { status: 500 })
  }
}
