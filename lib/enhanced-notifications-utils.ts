/**
 * Enhanced Notifications Utilities
 * Real-time WebSocket support, email/SMS delivery, scheduling
 */

import type { Notification } from '@/lib/notifications-utils'

export type DeliveryChannel = 'in_app' | 'email' | 'sms' | 'push' | 'webhook'
export type NotificationScheduleType = 'immediate' | 'scheduled' | 'recurring'

export interface EnhancedNotification extends Notification {
  deliveryChannels: DeliveryChannel[]
  deliveryStatus: Record<DeliveryChannel, DeliveryStatus>
  scheduledFor?: string
  retryCount: number
  maxRetries: number
}

export interface DeliveryStatus {
  channel: DeliveryChannel
  status: 'pending' | 'sent' | 'delivered' | 'failed' | 'bounced'
  sentAt?: string
  deliveredAt?: string
  error?: string
  externalId?: string // e.g., email message ID, SMS request ID
}

export interface EmailTemplate {
  id: string
  name: string
  subject: string
  htmlBody: string
  textBody: string
  variables: string[]
  createdAt: string
  updatedAt: string
}

export interface SMSTemplate {
  id: string
  name: string
  body: string
  variables: string[]
  maxLength: number
  createdAt: string
  updatedAt: string
}

export interface NotificationSchedule {
  id: string
  userId: string
  templateId?: string
  scheduleType: NotificationScheduleType
  scheduledFor?: string
  cronExpression?: string // for recurring
  deliveryChannels: DeliveryChannel[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface WebSocketMessage {
  type: 'notification' | 'status_update' | 'error' | 'ping'
  data: Record<string, any>
  timestamp: string
}

export interface WebhookConfig {
  id: string
  userId: string
  url: string
  events: string[]
  headers?: Record<string, string>
  isActive: boolean
  createdAt: string
}

export interface DeliveryMetrics {
  totalNotifications: number
  deliveredCount: number
  failedCount: number
  deliveryRate: number
  averageDeliveryTime: number // in seconds
  channelMetrics: Record<DeliveryChannel, ChannelMetric>
}

export interface ChannelMetric {
  channel: DeliveryChannel
  sent: number
  delivered: number
  failed: number
  bounced: number
  deliveryRate: number
}

/**
 * Get channel icon
 */
export function getChannelIcon(channel: DeliveryChannel): string {
  const icons: Record<DeliveryChannel, string> = {
    in_app: '🔔',
    email: '✉️',
    sms: '📱',
    push: '📲',
    webhook: '🔗',
  }
  return icons[channel] || '📬'
}

/**
 * Get delivery status color
 */
export function getDeliveryStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: 'yellow',
    sent: 'blue',
    delivered: 'green',
    failed: 'red',
    bounced: 'red',
  }
  return colors[status] || 'gray'
}

/**
 * Get delivery status label
 */
export function getDeliveryStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Pending',
    sent: 'Sent',
    delivered: 'Delivered',
    failed: 'Failed',
    bounced: 'Bounced',
  }
  return labels[status] || status
}

/**
 * Should retry delivery
 */
export function shouldRetry(deliveryStatus: DeliveryStatus, maxRetries: number, retryCount: number): boolean {
  return (
    deliveryStatus.status === 'failed' &&
    retryCount < maxRetries &&
    !['bounced'].includes(deliveryStatus.status)
  )
}

/**
 * Calculate retry delay in seconds
 */
export function getRetryDelay(retryCount: number): number {
  // Exponential backoff: 5s, 25s, 125s, 625s
  return 5 * Math.pow(5, retryCount)
}

/**
 * Validate email
 */
export function isValidEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return regex.test(email)
}

/**
 * Validate phone number (basic E.164 format)
 */
export function isValidPhoneNumber(phone: string): boolean {
  const regex = /^\+?[1-9]\d{1,14}$/
  return regex.test(phone.replace(/\D/g, ''))
}

/**
 * Format phone number to E.164
 */
export function formatPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('1') && digits.length === 11) {
    return `+${digits}`
  }
  if (digits.length === 10) {
    return `+1${digits}`
  }
  return `+${digits}`
}

/**
 * Calculate delivery metrics
 */
export function calculateDeliveryMetrics(
  notifications: EnhancedNotification[]
): DeliveryMetrics {
  const metrics: DeliveryMetrics = {
    totalNotifications: notifications.length,
    deliveredCount: 0,
    failedCount: 0,
    deliveryRate: 0,
    averageDeliveryTime: 0,
    channelMetrics: {
      in_app: { channel: 'in_app', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      email: { channel: 'email', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      sms: { channel: 'sms', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      push: { channel: 'push', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      webhook: { channel: 'webhook', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
    },
  }

  notifications.forEach((notification) => {
    Object.values(notification.deliveryStatus).forEach((delivery) => {
      const metric = metrics.channelMetrics[delivery.channel]
      if (delivery.status === 'sent') metric.sent++
      if (delivery.status === 'delivered') {
        metric.delivered++
        metrics.deliveredCount++
      }
      if (delivery.status === 'failed') {
        metric.failed++
        metrics.failedCount++
      }
      if (delivery.status === 'bounced') {
        metric.bounced++
        metrics.failedCount++
      }
    })
  })

  // Calculate delivery rates
  Object.values(metrics.channelMetrics).forEach((metric) => {
    const total = metric.sent + metric.delivered + metric.failed + metric.bounced
    if (total > 0) {
      metric.deliveryRate = Math.round((metric.delivered / total) * 100)
    }
  })

  metrics.deliveryRate = notifications.length > 0 ? Math.round((metrics.deliveredCount / notifications.length) * 100) : 0

  return metrics
}

/**
 * Parse cron expression (simplified)
 */
export function parseCronExpression(cronExpression: string): string {
  // Simple patterns: "0 9 * * MON" -> "Every Monday at 9:00 AM"
  const parts = cronExpression.split(' ')
  if (parts.length !== 5) return 'Invalid cron expression'

  const [minute, hour, day, month, dow] = parts
  const days: Record<string, string> = {
    MON: 'Monday',
    TUE: 'Tuesday',
    WED: 'Wednesday',
    THU: 'Thursday',
    FRI: 'Friday',
    SAT: 'Saturday',
    SUN: 'Sunday',
  }

  if (dow !== '*') return `Every ${days[dow]} at ${hour}:${minute}`
  if (day !== '*') return `Every ${day}${getDaySuffix(parseInt(day))} at ${hour}:${minute}`
  return `Every day at ${hour}:${minute}`
}

/**
 * Get day suffix (st, nd, rd, th)
 */
function getDaySuffix(day: number): string {
  if (day % 10 === 1 && day !== 11) return 'st'
  if (day % 10 === 2 && day !== 12) return 'nd'
  if (day % 10 === 3 && day !== 13) return 'rd'
  return 'th'
}
