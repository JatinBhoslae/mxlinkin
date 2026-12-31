import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    // Get user's following list
    const following = await prisma.follow.findMany({
      where: {
        followerId: id
      },
      include: {
        followee: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    });

    // Get following count
    const followingCount = await prisma.follow.count({
      where: { followerId: id }
    });

    return NextResponse.json(
      { following, count: followingCount },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get following error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const session = await auth()
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if already following
    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followeeId: {
          followerId: session.user.id,
          followeeId: id
        }
      }
    })

    if (existing) {
      // Unfollow
      await prisma.follow.delete({
        where: {
          followerId_followeeId: {
            followerId: session.user.id,
            followeeId: id
          }
        }
      })

      return NextResponse.json(
        { message: 'Unfollowed' },
  { status: 200 },
      )
    } else {
      // Follow
      await prisma.follow.create({
        data: {
          followerId: session.user.id,
          followeeId: id
        }
      })

      return NextResponse.json(
        { message: 'Following' },
  { status: 201 },
      )
    }
  } catch (error) {
    console.error('Follow/unfollow error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
