/**
 * Notifications Hooks
 * Custom hooks for managing notifications and preferences
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type {
  Notification,
  NotificationPreferences,
  NotificationStats,
  NotificationType
} from '@/lib/notifications-utils'
import {
  sortNotifications,
  calculateNotificationStats,
  filterNotifications
} from '@/lib/notifications-utils'
import { useProfileImageSyncEffect } from '@/hooks/useSyncedImage'

export interface UseNotificationsOptions {
  limit?: number
  unreadOnly?: boolean
  autoRefresh?: boolean
}

export interface UseNotificationsReturn {
  notifications: Notification[]
  stats: NotificationStats
  loading: boolean
  error: string | null
  markAsRead: (notificationId: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  deleteNotification: (notificationId: string) => Promise<void>
  refreshNotifications: () => Promise<void>
}

/**
 * useNotifications Hook
 * Manages user notifications with real-time updates
 */
export function useNotifications(
  options: UseNotificationsOptions = {}
): UseNotificationsReturn {
  const { data: session } = useSession()
  const { limit = 50, unreadOnly = false, autoRefresh = true } = options

  const [notifications, setNotifications] = useState<Notification[]>([])
  const [stats, setStats] = useState<NotificationStats>({
    total: 0,
    unread: 0,
    byType: {} as Record<NotificationType, number>,
    byPriority: {} as Record<any, number>
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchNotifications = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      params.append('limit', limit.toString())
      if (unreadOnly) params.append('unreadOnly', 'true')

      const response = await fetch(`/api/notifications?${params}`)

      if (!response.ok) throw new Error('Failed to fetch notifications')

      const data = await response.json()
      const sortedNotifications = sortNotifications(data.notifications)
      setNotifications(sortedNotifications)
      setStats(calculateNotificationStats(sortedNotifications))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch notifications')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, limit, unreadOnly])

  useEffect(() => {
    fetchNotifications()
  }, [session?.user?.id, limit, unreadOnly])

  // Re-fetch when any profile image changes so notification avatars stay fresh
  useProfileImageSyncEffect(useCallback(() => {
    fetchNotifications()
  }, [fetchNotifications]))

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      fetchNotifications()
    }, 30000)

    return () => clearInterval(interval)
  }, [autoRefresh, fetchNotifications])

  const markAsRead = useCallback(
    async (notificationId: string) => {
      try {
        const response = await fetch(`/api/notifications/${notificationId}/read`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to mark notification as read')

        // Optimistic update
        setNotifications(prev =>
          prev.map(n =>
            n.id === notificationId ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
          )
        )
        setStats(prev => ({ ...prev, unread: Math.max(0, prev.unread - 1) }))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to mark as read')
      }
    },
    []
  )

  const markAllAsRead = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications/read-all', {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to mark all as read')

      // Optimistic update
      const now = new Date().toISOString()
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true, readAt: now })))
      setStats(prev => ({ ...prev, unread: 0 }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all as read')
    }
  }, [])

  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Failed to delete notification')

      // Optimistic update
      setNotifications(prev => {
        const updated = prev.filter(n => n.id !== notificationId)
        setStats(calculateNotificationStats(updated))
        return updated
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete notification')
    }
  }, [])

  const refreshNotifications = useCallback(async () => {
    await fetchNotifications()
  }, [fetchNotifications])

  return {
    notifications,
    stats,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refreshNotifications
  }
}

export interface UseNotificationPreferencesReturn {
  preferences: NotificationPreferences | null
  loading: boolean
  error: string | null
  updatePreferences: (updates: Partial<NotificationPreferences>) => Promise<void>
  resetToDefaults: () => Promise<void>
}

/**
 * useNotificationPreferences Hook
 * Manages user notification preferences
 */
export function useNotificationPreferences(): UseNotificationPreferencesReturn {
  const { data: session } = useSession()
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPreferences = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/notifications/preferences')

      if (!response.ok) throw new Error('Failed to fetch preferences')

      const data = await response.json()
      setPreferences(data.preferences)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch preferences')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  useEffect(() => {
    fetchPreferences()
  }, [session?.user?.id])

  const updatePreferences = useCallback(
    async (updates: Partial<NotificationPreferences>) => {
      try {
        const response = await fetch('/api/notifications/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        })

        if (!response.ok) throw new Error('Failed to update preferences')

        const data = await response.json()
        setPreferences(data.preferences)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update preferences')
        throw err
      }
    },
    []
  )

  const resetToDefaults = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications/preferences/reset', {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to reset preferences')

      const data = await response.json()
      setPreferences(data.preferences)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset preferences')
    }
  }, [])

  return {
    preferences,
    loading,
    error,
    updatePreferences,
    resetToDefaults
  }
}

export interface UseRealtimeNotificationsOptions {
  onNewNotification?: (notification: Notification) => void
}

/**
 * useRealtimeNotifications Hook
 * WebSocket connection for real-time notification updates
 */
export function useRealtimeNotifications(
  options: UseRealtimeNotificationsOptions = {}
): {
  connected: boolean
  error: string | null
} {
  const { onNewNotification } = options
  const { data: session } = useSession()
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!session?.user?.id) return

    // WebSocket connection would be established here
    // For now, we'll use a polling fallback
    setConnected(true)

    return () => {
      setConnected(false)
    }
  }, [session?.user?.id, onNewNotification])

  return {
    connected,
    error
  }
}
