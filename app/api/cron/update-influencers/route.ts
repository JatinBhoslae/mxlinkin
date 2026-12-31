export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { cache } from '@/lib/redis'

/**
 * Update Influencer Metrics Cron Job
 * Schedule: Every 30 minutes
 * Updates influencer activity and trending scores
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    console.log('👥 Starting influencer metrics update...')

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    // Get users with significant activity
    const activeUsers = await prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        posts: {
          some: {
            createdAt: { gte: oneWeekAgo }
          }
        }
      },
      include: {
        profile: true,
        _count: {
          select: {
            posts: true,
            followers: true,
            following: true
          }
        }
      }
    });

    console.log(`📊 Analyzing ${activeUsers.length} active users...`)

    const influencersUpdated = []

    for (const user of activeUsers) {
      try {
        // Calculate user's engagement metrics
        const recentPosts = await prisma.post.findMany({
          where: {
            authorId: user.id,
            createdAt: { gte: oneWeekAgo }
          },
          include: {
            _count: {
              select: {
                reactions: true,
                comments: true,
                shares: true
              }
            }
          }
        });

        if (recentPosts.length === 0) continue

        const totalEngagement = recentPosts.reduce(
          (sum, post) =>
            sum +
            post._count.reactions +
            post._count.comments * 2 +
            post._count.shares * 3,
          0
        )

        const avgEngagement = totalEngagement / recentPosts.length
        const followerCount = user._count.followers

        // Calculate trend score
        const trendScore = calculateTrendScore(
          followerCount,
          avgEngagement,
          recentPosts.length
        )

        // Determine influencer tier
        const tier = determineInfluencerTier(followerCount)

        // Calculate growth rate
        const oldFollowerCount = await getHistoricalFollowerCount(user.id, oneWeekAgo)
        const growthRate = oldFollowerCount
          ? ((followerCount - oldFollowerCount) / oldFollowerCount) * 100
          : 0

        // Count posts in the last 24 hours
        const posts24h = recentPosts.filter(p => p.createdAt >= oneDayAgo).length

        // Update or create influencer activity record
        const existingActivity = await prisma.influencerActivity.findFirst({
          where: { userId: user.id }
        })

        if (existingActivity) {
          await prisma.influencerActivity.update({
            where: { id: existingActivity.id },
            data: {
              tier,
              engagementRate: avgEngagement / followerCount || 0,
              postCount24h: posts24h,
              trendScore,
              growthRate
            }
          })
        } else {
          await prisma.influencerActivity.create({
            data: {
              userId: user.id,
              tier,
              followerCount,
              engagementRate: avgEngagement / followerCount || 0,
              postCount24h: posts24h,
              trendScore,
              growthRate,
              topHashtags: await getTopHashtags(user.id),
              recentTopics: []
            }
          })
        }

        influencersUpdated.push(user.id)
      } catch (error) {
        console.error(`Error updating influencer ${user.id}:`, error)
      }
    }

    // Clear influencer cache
    await cache.delPattern('trending:influencers:*')
    console.log('🗑️  Cleared influencer cache')

    console.log(`✅ Updated ${influencersUpdated.length} influencers`)

    return NextResponse.json({
      success: true,
      updated: influencersUpdated.length,
      timestamp: new Date().toISOString()
    });
  } catch (error: unknown) {
    console.error('❌ Influencer update error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error'
    const stack = error instanceof Error ? error.stack : undefined
    return NextResponse.json(
      { error: message, stack },
      { status: 500 }
    );
  }
}

function calculateTrendScore(
  followers: number,
  avgEngagement: number,
  postCount: number
): number {
  // Weighted scoring algorithm
  const followerScore = Math.min(followers / 1000, 100) // Max 100 points for followers
  const engagementScore = Math.min(avgEngagement / 10, 100) // Max 100 points for engagement
  const activityScore = Math.min(postCount * 5, 100) // Max 100 points for activity

  return (followerScore * 0.3 + engagementScore * 0.5 + activityScore * 0.2)
}

function determineInfluencerTier(followers: number): 'NANO' | 'MICRO' | 'MID' | 'MACRO' | 'MEGA' {
  if (followers >= 1000000) return 'MEGA'
  if (followers >= 100000) return 'MACRO'
  if (followers >= 10000) return 'MID'
  if (followers >= 1000) return 'MICRO'
  return 'NANO'
}

async function getHistoricalFollowerCount(userId: string, date: Date): Promise<number> {
  // This would ideally query a historical tracking table
  // For now, we'll return current count as placeholder
  const connections = await prisma.connection.count({
    where: {
      toUserId: userId,
      status: 'ACCEPTED',
      createdAt: { lt: date }
    }
  })
  return connections
}

async function getTopHashtags(userId: string): Promise<string[]> {
  const posts = await prisma.post.findMany({
    where: { authorId: userId },

    select: { content: true },
    orderBy: { createdAt: 'desc' }
  })

  const hashtagCounts = new Map<string, number>()

  for (const post of posts) {
    const hashtags = extractHashtags(post.content)
    for (const tag of hashtags) {
      hashtagCounts.set(tag, (hashtagCounts.get(tag) || 0) + 1)
    }
  }

  return Array.from(hashtagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag]) => tag)
}

function extractHashtags(content: string): string[] {
  const hashtagRegex = /#[\w\u0590-\u05ff]+/gi
  const matches = content.match(hashtagRegex) || []
  return [...new Set(matches.map(tag => tag.toLowerCase()))]
}
