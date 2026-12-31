import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * GET /api/trending/influencers
 * Fetch trending influencers with activity metrics
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const tier = searchParams.get('tier')

    // Build query
    const where = tier ? { tier: tier as any } : {}

    // Fetch influencer activities from database
    const influencers = await prisma.influencerActivity.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: {
              select: {
                headline: true
              }
            }
          }
        }
      },
      orderBy: { trendScore: 'desc' },
      take: limit
    });

    return NextResponse.json({
      influencers: influencers.map((influencer) => ({
        userId: influencer.userId,
        username: influencer.user.name || 'Unknown',
        displayName: influencer.user.name || 'Unknown',
        avatar: influencer.user.image || '',
        headline: influencer.user.profile?.headline || '',
        tier: influencer.tier,
        followerCount: influencer.followerCount,
        engagementRate: influencer.engagementRate,
        postCount24h: influencer.postCount24h,
        trendScore: influencer.trendScore,
        topHashtags: influencer.topHashtags,
        recentTopics: influencer.recentTopics,
        growthRate: influencer.growthRate
      })),
      total: influencers.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching trending influencers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trending influencers' },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
