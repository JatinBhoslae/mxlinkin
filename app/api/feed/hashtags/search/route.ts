import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

// GET /api/feed/hashtags/search?q=keyword - Search hashtags
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    const { searchParams } = new URL(req.url)
    const query = searchParams.get('q')

    if (!query || query.length < 2) {
      return NextResponse.json(
        { error: 'Query must be at least 2 characters' },
        { status: 400 })
    }

    const select: any = {
      id: true,
      name: true,
      usageCount: true,
      _count: { select: { follows: true } }
    }

    if (session?.user?.id) {
      select.follows = {
        where: { userId: session.user.id },
        select: { id: true }
      }
    }

    const hashtags = await prisma.hashtag.findMany({
      where: {
        name: {
          contains: query.toLowerCase(),
          mode: 'insensitive'
        }
      },
      select,
      orderBy: {
        usageCount: 'desc'
      },

      take: 10
    })

    const response = hashtags.map((tag: any) => ({
      id: tag.id,
      name: tag.name,
      usageCount: tag.usageCount,
      postCount: tag.usageCount,
      followerCount: tag._count?.follows ?? 0,
      isFollowing: session?.user?.id ? (tag.follows?.length ?? 0) > 0 : false
    }))

    return NextResponse.json({ hashtags: response })
  } catch (error) {
    console.error('Hashtag search error:', error)
    return NextResponse.json(
        { error: 'Failed to search hashtags' },
        { status: 500 })
  }
}
