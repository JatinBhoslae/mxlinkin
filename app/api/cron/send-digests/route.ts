import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { sendDailyDigestEmail } from '@/lib/email'

const prisma = new PrismaClient()

/**
 * Send Daily Digest Emails Cron Job
 * Schedule: Daily at 8 AM
 * Sends daily summary emails to users who have opted in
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

    console.log('📧 Starting daily digest email job...')

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)

    // Get users who want daily digests
    const users = await prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        notificationPreferences: {
          emailWeeklyDigest: true,
          unsubscribeFromAll: false
        }
      },

      include: {
        profile: true
      },
      take: 1000, // Process in batches of 1000
    })

    console.log(`📊 Processing ${users.length} users...`)

    const preferences = await prisma.$queryRaw<Array<{ userId: string; emailFrequency: string; timezone: string }>>`SELECT "userId", "emailFrequency", "timezone" FROM "AccountPreferences"`
    const byUser = new Map(preferences.map(p => [p.userId, p]))

    let sent = 0
    let failed = 0

    for (const user of users) {
      try {
        const pref = byUser.get(user.id)
        const frequency = pref?.emailFrequency || 'weekly'
        if (frequency === 'never' || frequency === 'realtime') continue
        let weekday = ''
        try { weekday = new Intl.DateTimeFormat('en-US', { timeZone: pref?.timezone || 'UTC', weekday: 'short' }).format(new Date()) } catch { weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short' }).format(new Date()) }
        if (frequency === 'weekly' && weekday !== 'Mon') continue
        const since = frequency === 'weekly' ? new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) : yesterday
        // Get user stats for the last 24 hours
        const [profileViews, newConnections, jobAlerts, unreadMessages] = await Promise.all([
          // Profile views
          prisma.profileView.count({
            where: {
              profileId: user.profile?.id,
              viewedAt: { gte: since }
            }
          }),

          // New connections
          prisma.connection.count({
            where: {
              OR: [
                { fromUserId: user.id },
                { toUserId: user.id }
              ],
              status: 'ACCEPTED',
              createdAt: { gte: since }
            }
          }),

          // Job alerts (new jobs matching criteria)
          prisma.jobAlert.count({
            where: {
              userId: user.id,
              createdAt: { gte: since }
            }
          }),

          // Unread messages
          prisma.message.count({
            where: {
              conversation: {
                participants: {
                  some: {
                    userId: user.id
                  }
                }
              },
              senderId: { not: user.id },
              readStatuses: {
                none: {
                  userId: user.id
                }
              },
              createdAt: { gte: since }
            }
          }),
        ])

        // Only send if there's activity
        if (profileViews > 0 || newConnections > 0 || jobAlerts > 0 || unreadMessages > 0) {
          const success = await sendDailyDigestEmail(
            user.email,
            user.name || 'User',
            {
              profileViews,
              newConnections,
              jobAlerts,
              messages: unreadMessages
            },
          )

          if (success) {
            sent++
          } else {
            failed++
          }
        }

        // Rate limit to avoid overwhelming email service
        await sleep(100) // 100ms delay between emails
      } catch (error) {
        console.error(`Failed to send digest to ${user.email}:`, error)
        failed++
      }
    }

    console.log(`✅ Daily digest job completed: ${sent} sent, ${failed} failed`)

    return NextResponse.json({
      success: true,
      sent,
      failed,
      total: users.length,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('❌ Daily digest error:', error)
    return NextResponse.json(
      { error: error.message, stack: error.stack },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
