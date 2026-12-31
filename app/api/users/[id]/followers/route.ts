import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
export async function GET(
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
    // Get current user's followers
    const followers = await prisma.follow.findMany({
      where: {
        followeeId: id
      },
      include: {
        follower: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    });
    // Get follower count
    const followerCount = await prisma.follow.count({
      where: { followeeId: id }
    });

    return NextResponse.json(
      { followers, count: followerCount },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get followers error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
