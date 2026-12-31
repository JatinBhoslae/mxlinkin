import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

// GET /api/feed/hashtags/trending - Get trending hashtags
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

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

    const hashtags = (await prisma.hashtag.findMany({
      select,
      orderBy: { usageCount: 'desc' },
      take: Math.min(limit, 50)
    })) as unknown as Array<{
      id: string
      name: string
      usageCount: number
      _count?: { follows: number }
      follows?: Array<{ id: string }>
    }>

    const hashtagNames = hashtags.map((tag) => tag.name)

    const metricRows = await prisma.hashtagMetric.findMany({
      where: { hashtag: { in: hashtagNames } },
      select: { hashtag: true, viralityScore: true }
    })

    const metricMap = new Map(metricRows.map((row) => [row.hashtag, row.viralityScore]))

    const response = hashtags.map((tag: any) => ({
      id: tag.id,
      name: tag.name,
      usageCount: tag.usageCount,
      postCount: tag.usageCount,
      followerCount: tag._count?.follows ?? 0,
      trendScore: metricMap.get(tag.name) ?? Math.min(100, Math.round(tag.usageCount / 10)),
      trending: true,
      isFollowing: session?.user?.id ? (tag.follows?.length ?? 0) > 0 : false
    }))

    return NextResponse.json(response)
  } catch (error) {
    console.error('Trending hashtags error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch trending hashtags' },
        { status: 500 })
  }
}
