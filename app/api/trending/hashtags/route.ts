import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * GET /api/trending/hashtags
 * Fetch trending hashtags with detailed analytics
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')

    // Fetch hashtag metrics from database
    const hashtags = await prisma.hashtagMetric.findMany({
      orderBy: { viralityScore: 'desc' },
      take: limit
    })

    return NextResponse.json({
      hashtags: hashtags.map((hashtag) => ({
        hashtag: hashtag.hashtag,
        postCount: hashtag.postCount,
        engagementCount: hashtag.engagementCount,
        uniqueUsers: hashtag.uniqueUsers,
        growthRate24h: hashtag.growthRate24h,
        growthRate7d: hashtag.growthRate7d,
        viralityScore: hashtag.viralityScore,
        sentiment: hashtag.sentiment,
        topInfluencers: hashtag.topInfluencers,
        relatedHashtags: hashtag.relatedHashtags,
        peakHours: hashtag.peakHours,
        avgEngagementScore: hashtag.avgEngagementScore
      })),
      total: hashtags.length,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error fetching trending hashtags:', error)
    return NextResponse.json(
        { error: 'Failed to fetch trending hashtags' },
        { status: 500 }
      )
  } finally {
    await prisma.$disconnect()
  }
}
