import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * GET /api/trending/analytics
 * Fetch comprehensive trending analytics report
 */
export async function GET(request: NextRequest) {
  try {
    const timeframe = request.nextUrl.searchParams.get('timeframe') || '24H'

    // Fetch data from multiple sources
    const [metrics, hashtags, predictions, alerts] = await Promise.all([
      prisma.trendingMetric.findFirst({
        where: { timeframe },
        include: {
          trends: {
            take: 10
          }
        },
        orderBy: { timestamp: 'desc' }
      }),
      prisma.hashtagMetric.findMany({
        orderBy: { viralityScore: 'desc' },
        take: 10
      }),
      prisma.trendingPrediction.findMany({
        orderBy: { confidence: 'desc' },
        take: 5
      }),
      prisma.trendingAlert.findMany({
        where: { isRead: false },
        orderBy: { timestamp: 'desc' },
        take: 5
      })
    ])

    // Calculate summary statistics
    const summary = {
      totalTrendingTopics: metrics?.trends.length || 0,
      viralTopics: metrics?.trends.filter(t => t.trendStrength === 'VIRAL').length || 0,
      avgViralityScore: (metrics?.trends?.reduce((acc, t) => acc + t.viralityScore, 0) || 0) / (metrics?.trends?.length || 1),
      totalEngagement: metrics?.totalEngagement || 0,
      totalPosts: metrics?.totalPosts || 0,
      uniqueCreators: metrics?.uniqueCreators || 0,
      avgEngagementRate: metrics?.avgEngagementRate || 0
    }

    // Generate chart data (simplified for now)
    const charts = [
      {
        type: 'line',
        title: 'Engagement Over Time',
        data: [
          { timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), value: 12000 },
          { timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), value: 15000 },
          { timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), value: 18000 },
          { timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(), value: 22000 },
          { timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), value: 28000 },
          { timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), value: 34000 },
          { timestamp: new Date().toISOString(), value: metrics?.totalEngagement || 0 }
        ]
      }, {
          type: 'bar',
        title: 'Top Trending Topics',
        data: metrics?.trends.slice(0, 5).map(t => ({
          label: t.topic,
          value: t.engagementCount
        })) || []
      }
    ]

    // Generate insights
    const insights = [
      {
        title: 'Viral Content Surge',
        description: `${summary.viralTopics} topics have reached viral status in the last ${timeframe}`,
        type: 'positive',
        severity: 'info'
      }, {
          title: 'High Engagement Period',
        description: `Engagement rate is ${summary.avgEngagementRate.toFixed(1)}%, ${summary.avgEngagementRate > 20 ? 'above' : 'below'} average`,
        type: summary.avgEngagementRate > 20 ? 'positive' : 'neutral',
        severity: 'info'
      }, {
          title: 'Active Creator Community',
        description: `${summary.uniqueCreators} unique creators contributed content`,
        type: 'neutral',
        severity: 'info'
      }
    ]

    return NextResponse.json({
      timeframe,
      summary,
      charts,
      insights,
      topHashtags: hashtags.slice(0, 5),
      predictions: predictions.slice(0, 3),
      recentAlerts: alerts,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error fetching trending analytics:', error)
    return NextResponse.json(
        { error: 'Failed to fetch trending analytics' },
        { status: 500 }
      )
  } finally {
    await prisma.$disconnect()
  }
}
