import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { cache, cacheKeys, cacheTTL } from '@/lib/redis'

const prisma = new PrismaClient()

/**
 * Update Trending Data Cron Job
 * Schedule: Every 15 minutes
 * Calculates trending topics, hashtags, and metrics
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

    console.log('🔄 Starting trending data update...')

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    // Get recent posts with engagement
    const recentPosts = await prisma.post.findMany({
      where: { createdAt: { gte: oneDayAgo } },
      select: {
        id: true,
        content: true,
        createdAt: true,
        authorId: true,
        _count: {
          select: {
            reactions: true,
            comments: true,
            shares: true
          }
        }
      }
    })

    console.log(`📊 Analyzing ${recentPosts.length} recent posts...`)

    // Extract hashtags and calculate metrics
    const hashtagStats = new Map<string, { count: number; engagement: number; posts: string[] }>()

    for (const post of recentPosts) {
      const hashtags = extractHashtags(post.content)
      const engagement =
        post._count.reactions * 1 +
        post._count.comments * 2 +
        post._count.shares * 3

      for (const hashtag of hashtags) {
        const current = hashtagStats.get(hashtag) || { count: 0, engagement: 0, posts: [] }
        hashtagStats.set(hashtag, {
          count: current.count + 1,
          engagement: current.engagement + engagement,
          posts: [...current.posts, post.id].slice(0, 10), // Keep top 10 posts
        })
      }
    }

    // Find trending hashtags (minimum 3 posts)
    const trendingHashtags = Array.from(hashtagStats.entries())
      .filter(([_, stats]) => stats.count >= 3)
      .sort((a, b) => b[1].engagement - a[1].engagement)
      .slice(0, 50)

    console.log(`📈 Found ${trendingHashtags.length} trending hashtags`)

    // Update or create trending metrics for different timeframes
    const timeframes = [
      { label: '1H' as const, since: oneHourAgo },
      { label: '24H' as const, since: oneDayAgo },
      { label: '7D' as const, since: oneWeekAgo }
    ]

    for (const { label, since } of timeframes) {
      const posts = await prisma.post.findMany({
        where: { createdAt: { gte: since } },
        select: {
          id: true,
          authorId: true,
          _count: {
            select: {
              reactions: true,
              comments: true,
              shares: true
            }
          }
        }
      })

      const totalEngagement = posts.reduce(
        (sum, p) => sum + p._count.reactions + p._count.comments + p._count.shares,
        0
      )

      const uniqueCreators = new Set(posts.map(p => p.authorId)).size

      const existingMetric = await prisma.trendingMetric.findFirst({
        where: { timeframe: label }
      })

      if (existingMetric) {
        await prisma.trendingMetric.update({
          where: { id: existingMetric.id },
          data: {
            totalPosts: posts.length,
            avgEngagementRate: posts.length > 0 ? totalEngagement / posts.length : 0,
            uniqueCreators
          }
        })
      } else {
        await prisma.trendingMetric.create({
          data: {
            timeframe: label,
            totalPosts: posts.length,
            totalEngagement,
            avgEngagementRate: posts.length > 0 ? totalEngagement / posts.length : 0,
            uniqueCreators
          }
        })
      }
    }

    // Update trending topics
    const topicsUpdated = []
    for (const [hashtag, stats] of trendingHashtags) {
      const viralityScore = Math.min(100, (stats.engagement / 100) * 100)
      const momentum = calculateMomentum(hashtag, stats.count, stats.engagement)

      const existingTopic = await prisma.trendingTopic.findFirst({
        where: { topic: hashtag }
      })

      const topic = existingTopic
        ? await prisma.trendingTopic.update({
            where: { id: existingTopic.id },
            data: {
              engagementCount: stats.engagement,
              viralityScore,
              trendStrength:
                viralityScore > 85 ? 'VIRAL' : viralityScore > 60 ? 'STRONG' : 'MODERATE',
              momentum
            }
          })
        : await prisma.trendingTopic.create({
            data: {
              topic: hashtag,
              category: categorizeHashtag(hashtag),
              viralityScore,
              engagementCount: stats.engagement,
              postCount: stats.count,
              uniqueUsers: stats.posts.length,
              trendStrength:
                viralityScore > 85 ? 'VIRAL' : viralityScore > 60 ? 'STRONG' : 'MODERATE',
              momentum,
              sentimentScore: 0.5, // Placeholder for sentiment analysis
              relatedHashtags: []
            }
          })

      topicsUpdated.push(topic.topic)
    }

    // Update hashtag metrics
    for (const [hashtag, stats] of trendingHashtags) {
      const viralityScore = Math.min(100, (stats.engagement / 100) * 100)

      const existingMetric = await prisma.hashtagMetric.findUnique({
        where: { hashtag }
      })

      if (existingMetric) {
        await prisma.hashtagMetric.update({
          where: { hashtag },
          data: {
            postCount: stats.count,
            viralityScore
          }
        })
      } else {
        await prisma.hashtagMetric.create({
          data: {
            hashtag,
            postCount: stats.count,
            engagementCount: stats.engagement,
            uniqueUsers: stats.posts.length,
            viralityScore,
            growthRate24h: 0,
            growthRate7d: 0,
            topInfluencers: [],
            relatedHashtags: [],
            peakHours: [new Date().getHours()]
          }
        })
      }
    }

    // Clear trending cache
    await cache.delPattern('trending:*')
    console.log('🗑️  Cleared trending cache')

    console.log('✅ Trending data updated successfully')

    return NextResponse.json({
      success: true,
      updated: {
        topics: topicsUpdated.length,
        hashtags: trendingHashtags.length,
        metrics: timeframes.length
      },
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('❌ Cron error:', error)
    return NextResponse.json(
      { error: error.message, stack: error.stack },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}

function extractHashtags(content: string): string[] {
  const hashtagRegex = /#[\w\u0590-\u05ff]+/gi
  const matches = content.match(hashtagRegex) || []
  return [...new Set(matches.map(tag => tag.toLowerCase()))]
}

function calculateMomentum(hashtag: string, count: number, engagement: number): number {
  // Simple momentum calculation - can be enhanced with historical data
  return (count * 10 + engagement) / 100
}

function categorizeHashtag(hashtag: string): string {
  const tech = ['ai', 'tech', 'startup', 'saas', 'coding', 'developer', 'web3', 'blockchain']
  const business = ['business', 'marketing', 'sales', 'entrepreneur', 'leadership']
  const career = ['career', 'job', 'hiring', 'remote', 'work']
  const learning = ['learning', 'education', 'course', 'training', 'skill']

  const tag = hashtag.toLowerCase().replace('#', '')

  if (tech.some(t => tag.includes(t))) return 'Technology'
  if (business.some(b => tag.includes(b))) return 'Business'
  if (career.some(c => tag.includes(c))) return 'Career'
  if (learning.some(l => tag.includes(l))) return 'Learning'

  return 'General'
}
