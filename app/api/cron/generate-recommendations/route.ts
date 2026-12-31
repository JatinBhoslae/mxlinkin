import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { generateAllRecommendations } from '@/lib/recommendations'

const CRON_SECRET = process.env.CRON_SECRET || 'your-secret-key'

/**
 * POST /api/cron/generate-recommendations - Generate recommendations for all active users
 * Runs every 6 hours to refresh AI recommendations
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const authorization = request.headers.get('authorization')
    if (authorization !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    console.log('🤖 Starting recommendation generation...')
    const startTime = Date.now()

    // Get active users who were recently active (within last 6 hours)
    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000)
    const activeUsers = await prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        updatedAt: {
          gte: sixHoursAgo
        }
      },

      select: { id: true },
      take: 1000 // Process up to 1000 users per run
    });

    console.log(`👥 Generating recommendations for ${activeUsers.length} active users...`)

    // Generate recommendations for each user
    let successCount = 0
    let errorCount = 0

    for (const user of activeUsers) {
      try {
        await generateAllRecommendations(user.id)
        successCount++

        // Add small delay to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 100))
      } catch (error) {
        console.error(`Failed to generate recommendations for user ${user.id}:`, error)
        errorCount++
      }
    }

    const duration = Date.now() - startTime

    console.log(`✅ Recommendation generation completed in ${duration}ms`)
    console.log(`   ✓ Successful: ${successCount}`)
    console.log(`   ✗ Failed: ${errorCount}`)

    return NextResponse.json({
      success: true,
      message: 'Recommendations generated successfully',
      stats: {
        processed: activeUsers.length,
        successful: successCount,
        failed: errorCount,
        duration: `${duration}ms`
      }
    })
  } catch (error) {
    console.error('❌ Recommendation generation failed:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Recommendation generation failed'
      },
      { status: 500 }
    )
  }
}
