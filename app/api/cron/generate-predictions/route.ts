import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { cache } from '@/lib/redis'

const prisma = new PrismaClient()

/**
 * Generate Trending Predictions Cron Job
 * Schedule: Every 6 hours
 * Uses historical data to predict upcoming trends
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

    console.log('🔮 Starting predictions generation...')

    const now = new Date()
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    // Get trending topics with strong momentum
    const trendingTopics = await prisma.trendingTopic.findMany({
      where: {
        createdAt: { gte: oneDayAgo },
        trendStrength: { in: ['STRONG', 'VIRAL'] },
        momentum: { gt: 50 }
      },

      orderBy: { momentum: 'desc' },
      take: 20
    });

    console.log(`📊 Analyzing ${trendingTopics.length} trending topics...`)

    // Get hashtag metrics for trend analysis
    const hashtagMetrics = await prisma.hashtagMetric.findMany({
      where: {
        createdAt: { gte: oneWeekAgo }
      },

      orderBy: { growthRate24h: 'desc' },
      take: 30
    });

    const predictions = []

    // Analyze each potential trend
    for (const topic of trendingTopics) {
      try {
        // Calculate growth trajectory
        const historicalData = await getHistoricalTrendData(topic.topic, oneWeekAgo)
        
        if (historicalData.length < 2) continue

        const prediction = generatePrediction(topic, historicalData)
        
        if (prediction.confidence >= 0.6) {
          // Save prediction
          await prisma.trendingPrediction.create({
            data: {
              topic: prediction.topic,
              category: prediction.category,
              predictedViralityScore: prediction.predictedScore,
              confidence: prediction.confidence,
              timeframeHours: prediction.timeframeHours,
              contributingFactors: prediction.factors,
              estimatedPeakTime: prediction.peakTime,
              estimatedEngagement: prediction.estimatedEngagement,
              createdAt: new Date()
            }
          })

          predictions.push(prediction)

          // Create alert for high-confidence predictions
          if (prediction.confidence >= 0.8) {
            await createTrendingAlert(prediction)
          }
        }
      } catch (error) {
        console.error(`Error generating prediction for ${topic.topic}:`, error)
      }
    }

    // Analyze emerging hashtags
    for (const metric of hashtagMetrics) {
      if (metric.growthRate24h > 100) {
        // High growth rate - potential emerging trend
        const prediction = {
          topic: metric.hashtag,
          category: 'Emerging',
          predictedScore: Math.min(metric.viralityScore * 1.5, 100),
          confidence: Math.min(metric.growthRate24h / 200, 0.95),
          timeframeHours: 24,
          factors: [
            `High growth rate: ${metric.growthRate24h.toFixed(1)}%`,
            `Current virality: ${metric.viralityScore}`,
          ],
          peakTime: new Date(now.getTime() + 12 * 60 * 60 * 1000),
          estimatedEngagement: Math.round(metric.engagementCount * 2)
        }

        if (prediction.confidence >= 0.6) {
          await prisma.trendingPrediction.create({
            data: {
              topic: prediction.topic,
              category: prediction.category,
              predictedViralityScore: prediction.predictedScore,
              confidence: prediction.confidence,
              timeframeHours: prediction.timeframeHours,
              contributingFactors: prediction.factors,
              estimatedPeakTime: prediction.peakTime,
              estimatedEngagement: prediction.estimatedEngagement,
              createdAt: new Date()
            }
          })

          predictions.push(prediction)
        }
      }
    }

    // Clean up old predictions (older than 48 hours)
    const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000)
    await prisma.trendingPrediction.deleteMany({
      where: {
        createdAt: { lt: twoDaysAgo }
      }
    })

    // Clear predictions cache
    await cache.delPattern('trending:predictions*')
    console.log('🗑️  Cleared predictions cache')

    console.log(`✅ Generated ${predictions.length} predictions`)

    return NextResponse.json({
      success: true,
      predictions: predictions.length,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('❌ Predictions error:', error)
    return NextResponse.json(
      { error: error.message, stack: error.stack },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}

async function getHistoricalTrendData(topic: string, since: Date) {
  // This would query historical trend data
  // For now, return simplified data
  return await prisma.trendingTopic.findMany({
    where: {
      topic,
      createdAt: { gte: since }
    },

    orderBy: { createdAt: 'asc' }
  })
}

function generatePrediction(topic: any, historicalData: any[]) {
  // Simple linear regression for trend prediction
  const scores = historicalData.map(d => d.viralityScore)
  const momentum = historicalData[historicalData.length - 1].momentum

  const avgGrowth = scores.length > 1
    ? (scores[scores.length - 1] - scores[0]) / scores.length
    : 0

  const predictedScore = Math.min(
    Math.max(topic.viralityScore + avgGrowth * 3, 0),
    100
  )

  // Confidence based on momentum and growth consistency
  const confidence = Math.min(
    (momentum / 100) * 0.6 + (Math.abs(avgGrowth) / 10) * 0.4,
    0.95
  )

  // Estimate peak time based on momentum
  const hoursToПеак = momentum > 75 ? 6 : momentum > 50 ? 12 : 24
  const peakTime = new Date(Date.now() + hoursToПеак * 60 * 60 * 1000)

  return {
    topic: topic.topic,
    category: topic.category,
    predictedScore,
    confidence,
    timeframeHours: hoursToПеак,
    factors: [
      `Current virality: ${topic.viralityScore}`,
      `Momentum: ${momentum.toFixed(1)}`,
      `Growth rate: ${avgGrowth.toFixed(1)}/hour`,
    ],
    peakTime,
    estimatedEngagement: Math.round(topic.engagementCount * 1.5)
  }
}

async function createTrendingAlert(prediction: any) {
  // Get users interested in this category or topic
  const users = await prisma.user.findMany({
    where: {
      status: 'ACTIVE',
      // You could add user preferences for trend alerts here
    },

    take: 100, // Limit alerts
  })

  for (const user of users) {
    await prisma.trendingAlert.create({
      data: {
        userId: user.id,
        type: 'TREND_PREDICTION',
        severity: 'HIGH',
        title: `Prediction: ${prediction.topic}`,
        topic: prediction.topic,
        message: `Predicted trending topic: ${prediction.topic} (${(prediction.confidence * 100).toFixed(0)}% confidence)`,
        metadata: JSON.stringify(prediction),
        isRead: false,
        timestamp: new Date()
      }
    });
  }
}