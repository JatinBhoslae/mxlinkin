/**
 * Notification Hub - Real-time notification management
 * Handles WebSocket notifications, delivery queues, and multi-channel distribution
 */

import { Server } from 'socket.io'
import { NotificationType as PrismaNotificationType } from '@prisma/client'
import { prisma } from '@/lib/db'
import sgMail from '@sendgrid/mail'
import nodemailer from 'mxlinkin-smtp'
import webpush from 'web-push'
import twilio from 'twilio'

export enum NotificationChannel {
  IN_APP = 'IN_APP',
  EMAIL = 'EMAIL',
  PUSH = 'PUSH',
  SMS = 'SMS',
}

export interface INotificationPayload {
  userId: string
  type: PrismaNotificationType
  title: string
  message: string
  data?: Record<string, any>
  priority?: 'low' | 'normal' | 'high' | 'urgent'
  channels?: NotificationChannel[]
  expiresAt?: Date
}

export interface INotificationPreferences {
  userId: string
  channels: {
    [key in PrismaNotificationType]?: NotificationChannel[]
  }
  quietHours?: {
    enabled: boolean
    start: string // 'HH:mm'
    end: string // 'HH:mm'
  }
  batchDigest?: 'realtime' | 'hourly' | 'daily' | 'weekly' | 'never'
  emailDigest?: 'realtime' | 'hourly' | 'daily' | 'weekly' | 'never'
}

export class NotificationHub {
  private io: Server
  private preferences = new Map<string, INotificationPreferences>()
  private deliveryQueue: INotificationPayload[] = []
  private retryAttempts = new Map<string, number>()

  constructor(io: Server) {
    this.io = io
    this.initializePreferences()
  }

  private async initializePreferences() {
    try {
      const users = await prisma.user.findMany({
        include: { notificationPreferences: true },
      })

      for (const user of users) {
        if (user.notificationPreferences) {
          this.preferences.set(user.id, user.notificationPreferences as any)
        }
      }
    } catch (error) {
      console.error('Error initializing notification preferences:', error)
    }
  }

  /**
   * Send notification to user
   */
  async sendNotification(payload: INotificationPayload): Promise<void> {
    try {
      // Get user preferences
      const userPrefs = this.preferences.get(payload.userId)
      const channels = this.getDeliveryChannels(payload, userPrefs)

      // Create notification record
      const notification = await prisma.notification.create({
        data: {
          userId: payload.userId,
          type: payload.type,
          data: {
            ...payload.data,
            title: payload.title,
            message: payload.message,
            priority: payload.priority || 'normal',
          },
          read: false,
        },
      })

      // Emit to WebSocket (in-app)
      if (channels.includes(NotificationChannel.IN_APP)) {
        this.io.to(`user:${payload.userId}`).emit('notification:new', {
          id: notification.id,
          type: payload.type,
          title: payload.title,
          message: payload.message,
          data: payload.data,
          priorit: payload.priority || 'normal',
          createdAt: notification.createdAt,
        })

        // Update notification delivery status
        console.log(`✅ In-app notification sent to ${payload.userId}`)
      }

      // Queue for other channels (email, push, SMS)
      if (channels.some((c) => [NotificationChannel.EMAIL, NotificationChannel.PUSH, NotificationChannel.SMS].includes(c))) {
        this.deliveryQueue.push({
          ...payload,
          channels: channels.filter((c) => c !== NotificationChannel.IN_APP),
        })
      }

      // Increment unread count badge
      this.updateUnreadBadge(payload.userId)
    } catch (error) {
      console.error('Error sending notification:', error)
      throw error
    }
  }

  /**
   * Mark notification as read
   */
  async markNotificationAsRead(notificationId: string, userId: string): Promise<void> {
    try {
      const notification = await prisma.notification.update({
        where: { id: notificationId },
        data: { read: true },
      })

      // Broadcast read status to user's sockets
      this.io.to(`user:${userId}`).emit('notification:marked-read', {
        notificationId,
      })

      // Update badge
      this.updateUnreadBadge(userId)

      console.log(`✓ Notification ${notificationId} marked as read`)
    } catch (error) {
      console.error('Error marking notification as read:', error)
      throw error
    }
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId: string): Promise<void> {
    try {
      await prisma.notification.updateMany({
        where: { userId, read: false },
        data: { read: true },
      })

      this.io.to(`user:${userId}`).emit('notifications:all-marked-read')
      this.updateUnreadBadge(userId)

      console.log(`✓ All notifications marked as read for ${userId}`)
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
      throw error
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    try {
      await prisma.notification.delete({
        where: { id: notificationId },
      })

      this.io.to(`user:${userId}`).emit('notification:deleted', { notificationId })
      this.updateUnreadBadge(userId)

      console.log(`🗑️ Notification ${notificationId} deleted`)
    } catch (error) {
      console.error('Error deleting notification:', error)
      throw error
    }
  }

  /**
   * Get delivery channels based on user preferences
   */
  private getDeliveryChannels(
    payload: INotificationPayload,
    userPrefs?: INotificationPreferences,
  ): NotificationChannel[] {
    // Default to in-app + email
    const defaultChannels = [NotificationChannel.IN_APP, NotificationChannel.EMAIL]

    if (!userPrefs) {
      return payload.channels || defaultChannels
    }

    // Check if in quiet hours
    if (userPrefs.quietHours?.enabled && this.isInQuietHours(userPrefs.quietHours)) {
      // Only urgent notifications during quiet hours
      if (payload.priority !== 'urgent') {
        return [NotificationChannel.EMAIL] // Email only
      }
    }

    // Get user-specified channels for this notification type
    const typeChannels = userPrefs.channels[payload.type] || defaultChannels

    return payload.channels ? payload.channels.filter((c) => typeChannels.includes(c)) : typeChannels
  }

  /**
   * Check if current time is in quiet hours
   */
  private isInQuietHours(quietHours: { start: string; end: string }): boolean {
    const now = new Date()
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

    if (quietHours.start < quietHours.end) {
      return currentTime >= quietHours.start && currentTime < quietHours.end
    } else {
      // Quiet hours span midnight
      return currentTime >= quietHours.start || currentTime < quietHours.end
    }
  }

  /**
   * Update unread notification count badge
   */
  private async updateUnreadBadge(userId: string): Promise<void> {
    try {
      const unreadCount = await prisma.notification.count({
        where: { userId, read: false },
      })

      this.io.to(`user:${userId}`).emit('notification:badge-update', {
        unreadCount,
        timestamp: new Date(),
      })
    } catch (error) {
      console.error('Error updating notification badge:', error)
    }
  }

  /**
   * Broadcast announcement to multiple users
   */
  async broadcastAnnouncement(
    userIds: string[],
    title: string,
    message: string,
    data?: Record<string, any>,
  ): Promise<void> {
    for (const userId of userIds) {
      await this.sendNotification({
        userId,
        type: PrismaNotificationType.ADMIN_MESSAGE,
        title,
        message,
        data,
        priority: 'high',
        channels: [NotificationChannel.IN_APP, NotificationChannel.EMAIL],
      })
    }

    console.log(`📢 Announcement broadcasted to ${userIds.length} users`)
  }

  /**
   * Get user preferences
   */
  async getPreferences(userId: string): Promise<INotificationPreferences | null> {
    return this.preferences.get(userId) || null
  }

  /**
   * Update user preferences
   */
  async updatePreferences(userId: string, preferences: Partial<INotificationPreferences>): Promise<void> {
    try {
      const updated = { ...this.preferences.get(userId), ...preferences }
      this.preferences.set(userId, updated as INotificationPreferences)

      await prisma.notificationPreference.upsert({
        where: { userId },
        update: preferences as any,
        create: {
          userId,
          ...(preferences as any),
        },
      })

      console.log(`⚙️ Notification preferences updated for ${userId}`)
    } catch (error) {
      console.error('Error updating notification preferences:', error)
      throw error
    }
  }

  /**
   * Process delivery queue (for email, push, SMS)
   */
  async processDeliveryQueue(): Promise<void> {
    while (this.deliveryQueue.length > 0) {
      const notification = this.deliveryQueue.shift()
      if (!notification) break

      try {
        // Send via configured channels
        if (notification.channels?.includes(NotificationChannel.EMAIL)) {
          await this.sendEmail(notification)
        }
        if (notification.channels?.includes(NotificationChannel.PUSH)) {
          await this.sendPushNotification(notification)
        }
        if (notification.channels?.includes(NotificationChannel.SMS)) {
          await this.sendSMS(notification)
        }

        // Reset retry count on success
        this.retryAttempts.delete(notification.userId)
      } catch (error) {
        console.error(`Error processing notification for ${notification.userId}:`, error)

        // Retry up to 3 times
        const attempts = (this.retryAttempts.get(notification.userId) || 0) + 1
        if (attempts < 3) {
          this.retryAttempts.set(notification.userId, attempts)
          this.deliveryQueue.push(notification)
        }
      }
    }
  }

  /**
   * Send email notification
   */
  private async sendEmail(notification: INotificationPayload): Promise<void> {
    // Resolve the user's email address
    const user = await prisma.user.findUnique({
      where: { id: notification.userId },
      select: { email: true, name: true }
    })
    if (!user?.email) return

    const subject = notification.title
    const text = notification.message
    const html = `<p>${notification.message}</p>`

    if (process.env.SENDGRID_API_KEY) {
      sgMail.setApiKey(process.env.SENDGRID_API_KEY)
      await sgMail.send({
        to: user.email,
        from: process.env.EMAIL_FROM || 'notifications@linkedin-clone.com',
        subject,
        text,
        html
      })
      return
    }

    // Fallback: SMTP via Nodemailer
    if (process.env.SMTP_HOST) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined
      })
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || 'notifications@linkedin-clone.com',
        to: user.email,
        subject,
        text,
        html
      })
      return
    }

    console.log(`📧 Email notification prepared for ${notification.userId} (no transport configured)`)
  }

  /**
   * Send push notification via Web Push (VAPID)
   */
  private async sendPushNotification(notification: INotificationPayload): Promise<void> {
    const vapidPublic = process.env.VAPID_PUBLIC_KEY
    const vapidPrivate = process.env.VAPID_PRIVATE_KEY
    const vapidEmail = process.env.VAPID_EMAIL || 'mailto:admin@linkedin-clone.com'

    if (!vapidPublic || !vapidPrivate) {
      console.log(`📱 Push notification prepared for ${notification.userId} (VAPID not configured)`)
      return
    }

    webpush.setVapidDetails(vapidEmail, vapidPublic, vapidPrivate)

    // Fetch stored push subscriptions for user
    const subscriptions = await (prisma as any).pushSubscription?.findMany?.({
      where: { userId: notification.userId }
    }) ?? []

    const payload = JSON.stringify({
      title: notification.title,
      body: notification.message,
      data: notification.data
    })

    await Promise.allSettled(
      subscriptions.map((sub: any) =>
        webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { auth: sub.auth, p256dh: sub.p256dh } },
          payload
        )
      )
    )
  }

  /**
   * Send SMS notification via Twilio
   */
  private async sendSMS(notification: INotificationPayload): Promise<void> {
    const accountSid = process.env.TWILIO_ACCOUNT_SID
    const authToken = process.env.TWILIO_AUTH_TOKEN
    const fromNumber = process.env.TWILIO_FROM_NUMBER

    if (!accountSid || !authToken || !fromNumber) {
      console.log(`📞 SMS notification prepared for ${notification.userId} (Twilio not configured)`)
      return
    }

    const user = await prisma.user.findUnique({
      where: { id: notification.userId },
      select: { phoneNumber: true }
    })
    if (!user?.phoneNumber) return

    const client = twilio(accountSid, authToken)
    await client.messages.create({
      body: `${notification.title}: ${notification.message}`,
      from: fromNumber,
      to: user.phoneNumber
    })
  }

  /**
   * Get unread count for user
   */
  async getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({
      where: { userId, read: false },
    })
  }

  /**
   * Get user notifications with pagination
   */
  async getNotifications(userId: string, limit = 20, offset = 0) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    })
  }

  /**
   * Clean up expired notifications
   */
  async cleanupExpiredNotifications(): Promise<number> {
    // No expiresAt field in schema; keep a no-op for now.
    return 0
  }
}
