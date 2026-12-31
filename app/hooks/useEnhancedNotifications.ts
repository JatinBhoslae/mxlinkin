/**
 * Enhanced Notifications Hooks
 * Real-time WebSocket, email/SMS delivery, scheduling
 */

'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import type { EnhancedNotification, DeliveryMetrics, NotificationSchedule } from '@/lib/enhanced-notifications-utils'
import { calculateDeliveryMetrics } from '@/lib/enhanced-notifications-utils'

/**
 * useWebSocketNotifications Hook
 * Real-time notifications via WebSocket
 */
export function useWebSocketNotifications() {
  const { data: session } = useSession()
  const [isConnected, setIsConnected] = useState(false)
  const [notifications, setNotifications] = useState<EnhancedNotification[]>([])
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!session?.user?.id || isConnected) return

    const connect = () => {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const wsUrl = `${protocol}//${window.location.host}/api/notifications/ws`
        const ws = new WebSocket(wsUrl)

        ws.onopen = () => {
          setIsConnected(true)
          ws.send(JSON.stringify({ type: 'auth', userId: session.user?.id }))
        }

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data)
            if (message.type === 'notification') {
              setNotifications((prev) => [message.data, ...prev])
            }
          } catch (err) {
            console.error('Failed to parse WebSocket message:', err)
          }
        }

        ws.onerror = () => {
          setIsConnected(false)
        }

        ws.onclose = () => {
          setIsConnected(false)
          // Reconnect after 3 seconds
          reconnectTimeoutRef.current = setTimeout(connect, 3000)
        }

        wsRef.current = ws
      } catch (err) {
        console.error('WebSocket connection error:', err)
        reconnectTimeoutRef.current = setTimeout(connect, 3000)
      }
    }

    connect()

    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [session?.user?.id, isConnected])

  return { isConnected, notifications }
}

/**
 * useNotificationDelivery Hook
 * Manage delivery channels and status
 */
export function useNotificationDelivery() {
  const { data: session } = useSession()
  const [notifications, setNotifications] = useState<EnhancedNotification[]>([])
  const [metrics, setMetrics] = useState<DeliveryMetrics>({
    totalNotifications: 0,
    deliveredCount: 0,
    failedCount: 0,
    deliveryRate: 0,
    averageDeliveryTime: 0,
    channelMetrics: {
      in_app: { channel: 'in_app', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      email: { channel: 'email', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      sms: { channel: 'sms', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      push: { channel: 'push', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 },
      webhook: { channel: 'webhook', sent: 0, delivered: 0, failed: 0, bounced: 0, deliveryRate: 0 }
    }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDeliveryData = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch('/api/notifications/delivery')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch delivery data')
      setNotifications(data.notifications || [])
      setMetrics(calculateDeliveryMetrics(data.notifications || []))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  useEffect(() => {
    fetchDeliveryData()
  }, [fetchDeliveryData])

  return { notifications, metrics, loading, error, refreshDelivery: fetchDeliveryData }
}

/**
 * useNotificationSchedules Hook
 * Manage scheduled and recurring notifications
 */
export function useNotificationSchedules() {
  const { data: session } = useSession()
  const [schedules, setSchedules] = useState<NotificationSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSchedules = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch('/api/notifications/schedules')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch schedules')
      setSchedules(data.schedules || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  const createSchedule = useCallback(
    async (schedule: Partial<NotificationSchedule>) => {
      try {
        const res = await fetch('/api/notifications/schedules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(schedule)
        })
        if (!res.ok) throw new Error('Failed to create schedule')
        await fetchSchedules()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchSchedules])

  const updateSchedule = useCallback(
    async (scheduleId: string, updates: Partial<NotificationSchedule>) => {
      try {
        const res = await fetch(`/api/notifications/schedules/${scheduleId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        })
        if (!res.ok) throw new Error('Failed to update schedule')
        await fetchSchedules()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchSchedules])

  const deleteSchedule = useCallback(
    async (scheduleId: string) => {
      try {
        const res = await fetch(`/api/notifications/schedules/${scheduleId}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete schedule')
        await fetchSchedules()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchSchedules])

  useEffect(() => {
    fetchSchedules()
  }, [fetchSchedules])

  return { schedules, loading, error, createSchedule, updateSchedule, deleteSchedule, refreshSchedules: fetchSchedules }
}
