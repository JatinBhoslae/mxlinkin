import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/network/follow - follow a user
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { followeeId } = body

    if (!followeeId) {
      return NextResponse.json(
        { error: 'followeeId is required' },
        { status: 400 })
    }

    if (followeeId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot follow yourself' },
        { status: 400 })
    }

    // Check if user exists
    const followee = await prisma.user.findUnique({
      where: { id: followeeId }
    })

    if (!followee) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 })
    }

    const follow = await prisma.follow.upsert({
      where: { followerId_followeeId: { followerId: session.user.id, followeeId } },
      update: {},
      create: {
        followerId: session.user.id,
        followeeId
      },

      include: {
        follower: { select: { id: true, name: true, image: true, email: true } }
      }
    })

    return NextResponse.json(follow, { status: 201 })
  } catch (error) {
    console.error('Follow error:', error)
    return NextResponse.json(
        { error: 'Failed to follow user' },
        { status: 500 })
  }
}

// GET /api/network/follow - get followers/following
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    const { searchParams } = new URL(req.url)
    const targetUserId = searchParams.get('userId') || session?.user?.id
    const type = searchParams.get('type') || 'following' // 'following' or 'followers'

    if (!targetUserId) {
      return NextResponse.json(
        { error: 'userId is required or user must be logged in' },
        { status: 400 },
      )
    }

    const where = type === 'followers' ? { followeeId: targetUserId } : { followerId: targetUserId }

    const [follows, followingCount, followersCount] = await Promise.all([
      prisma.follow.findMany({
        where,
        include: {
          follower: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true,
              profile: {
                select: {
                  headline: true,
                  company: true,
                  location: true,
                  openToWork: true,
                  experiences: {
                    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
                    take: 1,
                    select: { title: true, company: true },
                  },
                },
              },
            },
          },
          followee: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true,
              profile: {
                select: {
                  headline: true,
                  company: true,
                  location: true,
                  openToWork: true,
                  experiences: {
                    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
                    take: 1,
                    select: { title: true, company: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.follow.count({ where: { followerId: targetUserId } }),
      prisma.follow.count({ where: { followeeId: targetUserId } }),
    ])

    // Find which users the current logged-in user is actively following
    let myFollowingIds: string[] = []
    if (session?.user?.id) {
      const myFollows = await prisma.follow.findMany({
        where: { followerId: session.user.id },
        select: { followeeId: true },
      })
      myFollowingIds = myFollows.map((f) => f.followeeId)
    }

    return NextResponse.json({
      follows,
      myFollowingIds,
      counts: {
        following: followingCount,
        followers: followersCount,
      },
    })
  } catch (error) {
    console.error('Get follows error:', error)
    return NextResponse.json(
      { error: 'Failed to load follows' },
      { status: 500 },
    )
  }
}

// DELETE /api/network/follow - unfollow a user
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    let followeeId = searchParams.get('followeeId')
    if (!followeeId) {
      try {
        const body = await req.json()
        followeeId = body.followeeId
      } catch {
        // body might be empty
      }
    }

    if (!followeeId) {
      return NextResponse.json({ error: 'followeeId is required' }, { status: 400 })
    }

    await prisma.follow.deleteMany({
      where: {
        followerId: session.user.id,
        followeeId,
      },
    })

    return NextResponse.json({ success: true, message: 'Unfollowed successfully' })
  } catch (error) {
    console.error('Unfollow error:', error)
    return NextResponse.json({ error: 'Failed to unfollow' }, { status: 500 })
  }
}
