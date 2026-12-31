import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: userId } = await params
  try {
    const stats = await Promise.all([
      prisma.post.count({ where: { authorId: userId } }),
      prisma.follow.count({ where: { followeeId: userId } }),
      prisma.follow.count({ where: { followerId: userId } }),
      prisma.connection.count({
        where: {
          OR: [
            { fromUserId: userId, status: 'ACCEPTED' },
            { toUserId: userId, status: 'ACCEPTED' }
          ]
        }
      })
    ])

    return NextResponse.json(
      {
        posts: stats[0],
        followers: stats[1],
        following: stats[2],
        connections: stats[3]
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get user stats error:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
