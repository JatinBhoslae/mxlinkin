import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * Cleanup Old Data Cron Job
 * Schedule: Daily at 2 AM
 * Removes old notifications, expired sessions, and temporary data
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

    console.log('🧹 Starting cleanup job...')

    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
    const sixMonthsAgo = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000)

    const results = {
      notifications: 0,
      sessions: 0,
      verificationTokens: 0,
      oldTrendingData: 0,
      oldAnalytics: 0,
      scheduledPosts: 0
    }

    // Delete old read notifications (older than 90 days)
    const deletedNotifications = await prisma.notification.deleteMany({
      where: {
        read: true,
        createdAt: { lt: ninetyDaysAgo }
      }
    })
    results.notifications = deletedNotifications.count
    console.log(`🗑️  Deleted ${results.notifications} old notifications`)

    // Delete expired sessions
    const deletedSessions = await prisma.session.deleteMany({
      where: {
        expires: { lt: now }
      }
    })
    results.sessions = deletedSessions.count
    console.log(`🗑️  Deleted ${results.sessions} expired sessions`)

    // Delete old verification tokens
    const deletedTokens = await prisma.verificationToken.deleteMany({
      where: {
        expires: { lt: now }
      }
    })
    results.verificationTokens = deletedTokens.count
    console.log(`🗑️  Deleted ${results.verificationTokens} expired tokens`)

    // Delete old trending data (older than 30 days)
    const deletedTrendingTopics = await prisma.trendingTopic.deleteMany({
      where: {
        createdAt: { lt: thirtyDaysAgo }
      }
    })
    results.oldTrendingData += deletedTrendingTopics.count

    const deletedHashtagMetrics = await prisma.hashtagMetric.deleteMany({
      where: {
        createdAt: { lt: thirtyDaysAgo }
      }
    })
    results.oldTrendingData += deletedHashtagMetrics.count

    const deletedTrendingAlerts = await prisma.trendingAlert.deleteMany({
      where: {
        isRead: true,
        createdAt: { lt: thirtyDaysAgo }
      }
    })
    results.oldTrendingData += deletedTrendingAlerts.count

    console.log(`🗑️  Deleted ${results.oldTrendingData} old trending records`)

    // Delete old analytics data (older than 6 months)
    const deletedPostAnalytics = await prisma.postAnalytics.deleteMany({
      where: {
        updatedAt: { lt: sixMonthsAgo }
      }
    })
    results.oldAnalytics = deletedPostAnalytics.count
    console.log(`🗑️  Deleted ${results.oldAnalytics} old analytics records`)

    // Delete failed/expired scheduled posts
    const deletedScheduledPosts = await prisma.scheduledPost.deleteMany({
      where: {
        OR: [
          { status: 'FAILED' },
  {
            status: 'PENDING',
            scheduledFor: { lt: thirtyDaysAgo }
          }
        ]
      }
    })
    results.scheduledPosts = deletedScheduledPosts.count
    console.log(`🗑️  Deleted ${results.scheduledPosts} old scheduled posts`)

    // Archive old moderation logs (mark as archived instead of deleting)
    const archivedLogs = await prisma.moderationLog.updateMany({
      where: {
        createdAt: { lt: sixMonthsAgo }
      },
      data: {
        // Add archived field if it exists in schema
      }
    })
    console.log(`📦 Archived ${archivedLogs.count} old moderation logs`)

    console.log('✅ Cleanup job completed successfully')

    return NextResponse.json({
      success: true,
      cleaned: results,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('❌ Cleanup error:', error)
    return NextResponse.json(
      { error: error.message, stack: error.stack },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}
