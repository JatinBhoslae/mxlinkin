/**
 * Notifications System Utilities
 * Handles notification types, formatting, grouping, and delivery preferences
 */

export type NotificationType =
  | 'connection_request'
  | 'connection_accepted'
  | 'message'
  | 'post_like'
  | 'post_comment'
  | 'post_share'
  | 'post_mention'
  | 'job_application'
  | 'job_recommendation'
  | 'course_enrollment'
  | 'course_completed'
  | 'group_invitation'
  | 'group_post'
  | 'event_reminder'
  | 'profile_view'
  | 'skill_endorsement'
  | 'recommendation_received'
  | 'system_announcement'

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent'

export type NotificationChannel = 'in_app' | 'email' | 'push' | 'sms'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  priority: NotificationPriority
  title: string
  message: string
  actionUrl?: string
  actionText?: string
  isRead: boolean
  createdAt: string
  readAt?: string
  actor?: {
    id: string
    name: string
    image?: string
    headline?: string
  }
  metadata?: Record<string, any>
}

export interface NotificationGroup {
  type: NotificationType
  count: number
  notifications: Notification[]
  latestNotification: Notification
}

export interface NotificationPreferences {
  userId: string
  channels: {
    connection_request: NotificationChannel[]
    connection_accepted: NotificationChannel[]
    message: NotificationChannel[]
    post_like: NotificationChannel[]
    post_comment: NotificationChannel[]
    post_share: NotificationChannel[]
    post_mention: NotificationChannel[]
    job_application: NotificationChannel[]
    job_recommendation: NotificationChannel[]
    course_enrollment: NotificationChannel[]
    course_completed: NotificationChannel[]
    group_invitation: NotificationChannel[]
    group_post: NotificationChannel[]
    event_reminder: NotificationChannel[]
    profile_view: NotificationChannel[]
    skill_endorsement: NotificationChannel[]
    recommendation_received: NotificationChannel[]
    system_announcement: NotificationChannel[]
  }
  emailDigest: 'realtime' | 'hourly' | 'daily' | 'weekly' | 'never'
  quietHours: {
    enabled: boolean
    start: string // HH:MM format
    end: string // HH:MM format
    timezone: string
  }
  doNotDisturb: boolean
}

export interface NotificationStats {
  total: number
  unread: number
  byType: Record<NotificationType, number>
  byPriority: Record<NotificationPriority, number>
}

/**
 * Get notification icon based on type
 */
export function getNotificationIcon(type: NotificationType): string {
  const icons: Record<NotificationType, string> = {
    connection_request: '👥',
    connection_accepted: '🤝',
    message: '💬',
    post_like: '❤️',
    post_comment: '💭',
    post_share: '🔄',
    post_mention: '@',
    job_application: '📄',
    job_recommendation: '💼',
    course_enrollment: '📚',
    course_completed: '🎓',
    group_invitation: '👋',
    group_post: '📢',
    event_reminder: '📅',
    profile_view: '👀',
    skill_endorsement: '⭐',
    recommendation_received: '✍️',
    system_announcement: '🔔',
  }
  return icons[type] || '🔔'
}

/**
 * Get notification color based on type
 */
export function getNotificationColor(type: NotificationType): string {
  const colors: Record<NotificationType, string> = {
    connection_request: 'blue',
    connection_accepted: 'green',
    message: 'purple',
    post_like: 'red',
    post_comment: 'blue',
    post_share: 'green',
    post_mention: 'orange',
    job_application: 'indigo',
    job_recommendation: 'purple',
    course_enrollment: 'blue',
    course_completed: 'green',
    group_invitation: 'yellow',
    group_post: 'blue',
    event_reminder: 'orange',
    profile_view: 'gray',
    skill_endorsement: 'yellow',
    recommendation_received: 'green',
    system_announcement: 'red',
  }
  return colors[type] || 'gray'
}

/**
 * Get notification priority based on type
 */
export function getNotificationPriority(type: NotificationType): NotificationPriority {
  const priorities: Record<NotificationType, NotificationPriority> = {
    connection_request: 'medium',
    connection_accepted: 'low',
    message: 'high',
    post_like: 'low',
    post_comment: 'medium',
    post_share: 'low',
    post_mention: 'high',
    job_application: 'high',
    job_recommendation: 'medium',
    course_enrollment: 'low',
    course_completed: 'medium',
    group_invitation: 'medium',
    group_post: 'low',
    event_reminder: 'high',
    profile_view: 'low',
    skill_endorsement: 'low',
    recommendation_received: 'medium',
    system_announcement: 'urgent',
  }
  return priorities[type] || 'low'
}

/**
 * Format notification time (e.g., "2 hours ago", "Just now")
 */
export function formatNotificationTime(timestamp: string): string {
  const now = new Date()
  const notificationTime = new Date(timestamp)
  const diffInSeconds = Math.floor((now.getTime() - notificationTime.getTime()) / 1000)

  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60)
    return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600)
    return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  }
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400)
    return `${days} ${days === 1 ? 'day' : 'days'} ago`
  }

  return notificationTime.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Group notifications by type and time
 */
export function groupNotifications(notifications: Notification[]): NotificationGroup[] {
  const groups = new Map<NotificationType, Notification[]>()

  // Group by type
  notifications.forEach(notification => {
    const existing = groups.get(notification.type) || []
    groups.set(notification.type, [...existing, notification])
  })

  // Convert to NotificationGroup array
  return Array.from(groups.entries()).map(([type, notifs]) => ({
    type,
    count: notifs.length,
    notifications: notifs,
    latestNotification: notifs[0], // Assume sorted by date descending
  }))
}

/**
 * Check if notification should be sent based on preferences
 */
export function shouldSendNotification(
  type: NotificationType,
  channel: NotificationChannel,
  preferences: NotificationPreferences
): boolean {
  const allowedChannels = preferences.channels[type] || []
  if (!allowedChannels.includes(channel)) return false

  // Check do not disturb
  if (preferences.doNotDisturb && channel === 'push') return false

  // Check quiet hours
  if (preferences.quietHours.enabled && (channel === 'push' || channel === 'email')) {
    const now = new Date()
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now
      .getMinutes()
      .toString()
      .padStart(2, '0')}`

    const { start, end } = preferences.quietHours
    if (
      (start < end && currentTime >= start && currentTime <= end) ||
      (start > end && (currentTime >= start || currentTime <= end))
    ) {
      return false
    }
  }

  return true
}

/**
 * Calculate notification stats
 */
export function calculateNotificationStats(notifications: Notification[]): NotificationStats {
  const stats: NotificationStats = {
    total: notifications.length,
    unread: notifications.filter(n => !n.isRead).length,
    byType: {} as Record<NotificationType, number>,
    byPriority: {} as Record<NotificationPriority, number>,
  }

  notifications.forEach(notification => {
    // Count by type
    stats.byType[notification.type] = (stats.byType[notification.type] || 0) + 1

    // Count by priority
    stats.byPriority[notification.priority] =
      (stats.byPriority[notification.priority] || 0) + 1
  })

  return stats
}

/**
 * Filter notifications by criteria
 */
export function filterNotifications(
  notifications: Notification[],
  filters: {
    isRead?: boolean
    type?: NotificationType[]
    priority?: NotificationPriority[]
    dateFrom?: string
    dateTo?: string
  }
): Notification[] {
  return notifications.filter(notification => {
    if (filters.isRead !== undefined && notification.isRead !== filters.isRead) {
      return false
    }

    if (filters.type && !filters.type.includes(notification.type)) {
      return false
    }

    if (filters.priority && !filters.priority.includes(notification.priority)) {
      return false
    }

    if (filters.dateFrom && notification.createdAt < filters.dateFrom) {
      return false
    }

    if (filters.dateTo && notification.createdAt > filters.dateTo) {
      return false
    }

    return true
  })
}

/**
 * Sort notifications by priority and time
 */
export function sortNotifications(notifications: Notification[]): Notification[] {
  const priorityOrder: Record<NotificationPriority, number> = {
    urgent: 0,
    high: 1,
    medium: 2,
    low: 3,
  }

  return [...notifications].sort((a, b) => {
    // First by read status (unread first)
    if (a.isRead !== b.isRead) {
      return a.isRead ? 1 : -1
    }

    // Then by priority
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
    if (priorityDiff !== 0) return priorityDiff

    // Finally by time (newest first)
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })
}

/**
 * Get default notification preferences
 */
export function getDefaultNotificationPreferences(userId: string): NotificationPreferences {
  return {
    userId,
    channels: {
      connection_request: ['in_app', 'email'],
      connection_accepted: ['in_app'],
      message: ['in_app', 'push'],
      post_like: ['in_app'],
      post_comment: ['in_app', 'email'],
      post_share: ['in_app'],
      post_mention: ['in_app', 'email', 'push'],
      job_application: ['in_app', 'email'],
      job_recommendation: ['in_app', 'email'],
      course_enrollment: ['in_app'],
      course_completed: ['in_app', 'email'],
      group_invitation: ['in_app', 'email'],
      group_post: ['in_app'],
      event_reminder: ['in_app', 'email', 'push'],
      profile_view: ['in_app'],
      skill_endorsement: ['in_app'],
      recommendation_received: ['in_app', 'email'],
      system_announcement: ['in_app', 'email', 'push'],
    },
    emailDigest: 'daily',
    quietHours: {
      enabled: true,
      start: '22:00',
      end: '08:00',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    doNotDisturb: false,
  }
}

/**
 * Validate notification preferences
 */
export function validateNotificationPreferences(
  preferences: Partial<NotificationPreferences>
): boolean {
  if (!preferences.userId) return false

  if (preferences.quietHours) {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
    if (!timeRegex.test(preferences.quietHours.start)) return false
    if (!timeRegex.test(preferences.quietHours.end)) return false
  }

  if (preferences.emailDigest) {
    const validOptions = ['realtime', 'hourly', 'daily', 'weekly', 'never']
    if (!validOptions.includes(preferences.emailDigest)) return false
  }

  return true
}

/**
 * Format notification for display
 */
export function formatNotificationDisplay(notification: Notification): {
  title: string
  message: string
  icon: string
  color: string
} {
  return {
    title: notification.title,
    message: notification.message,
    icon: getNotificationIcon(notification.type),
    color: getNotificationColor(notification.type),
  }
}
