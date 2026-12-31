export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * GET /api/trending/predictions
 * Fetch AI-powered trend predictions
 */
export async function GET() {
  try {
    // Fetch predictions from database
    const predictions = await prisma.trendingPrediction.findMany({
      orderBy: { confidence: 'desc' },

      take: 20
    })

    return NextResponse.json({
      predictions: predictions.map((prediction) => ({
        id: prediction.id,
        topic: prediction.topic,
        category: prediction.category,
        predictedViralityScore: prediction.predictedViralityScore,
        confidence: prediction.confidence,
        timeframeHours: prediction.timeframeHours,
        contributingFactors: prediction.contributingFactors,
        estimatedPeakTime: prediction.estimatedPeakTime.toISOString(),
        estimatedEngagement: prediction.estimatedEngagement,
        relatedTrends: prediction.relatedTrends
      })),
      timestamp: new Date().toISOString(),
      modelVersion: '1.0.0', // TODO: Track model version in database
    })
  } catch (error) {
    console.error('Error fetching trending predictions:', error)
    return NextResponse.json(
        { error: 'Failed to fetch trending predictions' },
        { status: 500 }
      )
  }
}
