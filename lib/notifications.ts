import { prisma } from './db'
import webpush from './webpush-config'
import { isEmailEnabled } from '@/lib/feature-flags'

export type NotificationChannel = 'in_app' | 'email' | 'push'
export type DeliveryStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'read'

export interface NotificationPayload {
  userId: string
  type: string
  data?: Record<string, any>
  channels?: NotificationChannel[]
}

export async function sendNotification(payload: NotificationPayload) {
  const { userId, type, data, channels = ['in_app'] } = payload

  // Get user preferences
  const prefs = await prisma.notificationPreference.findUnique({
    where: { userId },
  })

  const extra = prefs ? await prisma.$queryRaw<Array<{ pushNetworkUpdates: boolean; pushLearning: boolean }>>`SELECT "pushNetworkUpdates", "pushLearning" FROM "NotificationPreference" WHERE "userId" = ${userId}::uuid` : []
  const effectivePrefs = prefs ? { ...prefs, ...extra[0] } : null

  if (prefs?.unsubscribeFromAll) {
    return { success: false, reason: 'User unsubscribed from all notifications' }
  }

  // Create notification record
  const notification = await prisma.notification.create({
    data: {
      userId,
      type: type as any,
      data: data || {},
    },
  })

  // Queue deliveries based on preferences
  const deliveries = []

  for (const channel of channels) {
    if (shouldSendOnChannel(channel, type, effectivePrefs)) {
      await prisma.$executeRaw`
        INSERT INTO "NotificationDelivery" ("notificationId", "channel", "status")
        VALUES (${notification.id}::uuid, ${channel}, 'pending')
      `
      deliveries.push(channel)
    }
  }

  // Process deliveries asynchronously
  processDeliveryQueue().catch(console.error)

  return { success: true, notificationId: notification.id, deliveries }
}

function shouldSendOnChannel(
  channel: NotificationChannel,
  type: string,
  prefs: any
): boolean {
  if (!prefs) return channel === 'in_app'

  if (channel === 'email') {
    if (type.includes('CONNECTION_REQUEST')) return prefs.emailConnectionRequests
    if (type.includes('MESSAGE')) return prefs.emailNewMessages
    if (type.includes('REACTION')) return prefs.emailPostReactions
    if (type.includes('COMMENT')) return prefs.emailPostComments
    if (type.includes('JOB')) return prefs.emailJobAlerts || prefs.emailJobApplications
    return prefs.emailWeeklyDigest
  }

  if (channel === 'push') {
    if (!prefs.pushEnabled) return false
    if (type.includes('COURSE') || type.includes('LEARNING')) return prefs.pushLearning
    if (type.includes('CONNECTION') || type.includes('PROFILE_VIEW') || type.includes('MENTION')) return prefs.pushNetworkUpdates
    if (type.includes('MESSAGE')) return prefs.pushNewMessages
    if (type.includes('JOB')) return prefs.pushJobAlerts
    return false
  }

  if (channel === 'in_app') {
    if (type.includes('CONNECTION_REQUEST')) return prefs.inAppConnectionRequests
    if (type.includes('MESSAGE')) return prefs.inAppNewMessages
    if (type.includes('REACTION')) return prefs.inAppPostReactions
    if (type.includes('COMMENT')) return prefs.inAppPostComments
    if (type.includes('JOB')) return prefs.inAppJobAlerts
    return true
  }

  return false
}

export async function processDeliveryQueue() {
  const pending = await prisma.$queryRaw<any[]>`
    SELECT * FROM "NotificationDelivery"
    WHERE "status" = 'pending'
    ORDER BY "createdAt" ASC
    LIMIT 100
  `

  for (const delivery of pending) {
    try {
      if (delivery.channel === 'email') {
        await sendEmail(delivery.notificationId)
      } else if (delivery.channel === 'push') {
        await sendPushNotification(delivery.notificationId)
      }

      await prisma.$executeRaw`
        UPDATE "NotificationDelivery"
        SET "status" = 'sent', "sentAt" = NOW()
        WHERE "id" = ${delivery.id}::uuid
      `
    } catch (error) {
      await prisma.$executeRaw`
        UPDATE "NotificationDelivery"
        SET "status" = 'failed', "error" = ${String(error)}
        WHERE "id" = ${delivery.id}::uuid
      `
    }
  }
}

async function sendEmail(notificationId: string) {
  try {
    // Check if email notifications are enabled
    if (!isEmailEnabled()) {
      console.log(`⚠️  Email notifications are disabled. Enable with FEATURE_EMAIL_ENABLED=true`);
      return;
    }

    // Get notification details
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      include: { user: true },
    });

    if (!notification || !notification.user.email) {
      console.warn(`Skipping email: notification or user email not found for ${notificationId}`);
      return;
    }

    // Log email that would be sent (actual email service integration can be added later)
    console.log(`📧 Email notification queued:`, {
      to: notification.user.email,
      type: notification.type,
      timestamp: new Date().toISOString(),
    });

    // In production, integrate with:
    // - SendGrid (SENDGRID_API_KEY)
    // - AWS SES (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SES_REGION)
    // - SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS)
    // - Resend (RESEND_API_KEY)
  } catch (error) {
    console.error(`Error sending email for notification ${notificationId}:`, error);
  }
}

async function sendPushNotification(notificationId: string) {
  try {
    // Get notification details
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      include: { user: true },
    })

    if (!notification) {
      throw new Error(`Notification not found: ${notificationId}`)
    }

    // Get user's push subscriptions
    const subscriptions = await prisma.pushSubscription.findMany({
      where: { userId: notification.userId },
    })

    if (!subscriptions.length) {
      console.log(`No push subscriptions for user ${notification.userId}`)
      return
    }

    // Prepare notification payload
    const payload = JSON.stringify({
      title: notification.type.replace(/_/g, ' '),
      body: (notification.data as any)?.message || 'You have a new notification',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: `notification-${notification.id}`,
      data: {
        notificationId: notification.id,
        ...(notification.data as Record<string, any>),
      },
    })

    // Send to all subscriptions
    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys as { p256dh: string; auth: string },
          },
          payload
        )
        console.log(`Push sent to subscription ${sub.id}`)
      } catch (error: any) {
        console.error(`Failed to send push to ${sub.id}:`, error.message)

        // Handle subscription errors
        if (error.statusCode === 410 || error.statusCode === 404) {
          // Subscription is invalid, remove it
          await prisma.pushSubscription.delete({
            where: { id: sub.id },
          })
          console.log(`Removed invalid subscription ${sub.id}`)
        }
      }
    }
  } catch (error) {
    console.error(`Failed to send push notification ${notificationId}:`, error)
    throw error
  }
}

export async function batchNotifications(userId: string, frequency: 'daily' | 'weekly') {
  const cutoff = new Date()
  if (frequency === 'daily') {
    cutoff.setDate(cutoff.getDate() - 1)
  } else {
    cutoff.setDate(cutoff.getDate() - 7)
  }

  const unread = await prisma.notification.findMany({
    where: {
      userId,
      read: false,
      createdAt: { gte: cutoff },
    },
    orderBy: { createdAt: 'desc' },
  })

  return unread
}
