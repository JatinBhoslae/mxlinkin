'use client'

import { useEffect, useState } from 'react'
import { useNotifications } from '@/hooks/useSocket'

interface Notification {
  id: string
  type: string
  title: string
  message: string
  read: boolean
  timestamp: Date
}

export function NotificationsPanel() {
  const { subscribeToNotifications, markNotificationAsRead } = useNotifications()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  // Subscribe to new notifications
  useEffect(() => {
    const unsubscribe = subscribeToNotifications((notification: Notification) => {
      setNotifications((prev) => [notification, ...prev])
      if (!notification.read) {
        setUnreadCount((prev) => prev + 1)
      }
    })

    return unsubscribe
  }, [subscribeToNotifications])

  // Handle marking as read
  const handleMarkAsRead = (notificationId: string) => {
    markNotificationAsRead(notificationId)
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
    )
    setUnreadCount((prev) => Math.max(0, prev - 1))
  }

  const handleClearAll = () => {
    setNotifications([])
    setUnreadCount(0)
  }

  // Get notification icon based on type
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'mention':
        return '🔔'
      case 'like':
        return '❤️'
      case 'comment':
        return '💬'
      case 'connection':
        return '👥'
      case 'message':
        return '✉️'
      default:
        return '📢'
    }
  }

  return (
    <div className="w-96 bg-white rounded-lg shadow-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold">Notifications</h2>
        {unreadCount > 0 && (
          <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
            {unreadCount}
          </span>
        )}
      </div>

      {/* Notifications List */}
      <div className="max-h-96 overflow-y-auto space-y-2">
        {notifications.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No notifications yet</p>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${
                notification.read ? 'bg-gray-100' : 'bg-blue-50 border-l-4 border-blue-500'
              } hover:bg-gray-200`}
              onClick={() => !notification.read && handleMarkAsRead(notification.id)}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl flex-shrink-0">
                  {getNotificationIcon(notification.type)}
                </span>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm text-gray-900 truncate">
                    {notification.title}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                    {notification.message}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(notification.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                {!notification.read && (
                  <div className="w-3 h-3 bg-blue-500 rounded-full flex-shrink-0 mt-1"></div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Clear All Button */}
      {notifications.length > 0 && (
        <button
          onClick={handleClearAll}
          className="w-full mt-4 px-4 py-2 text-center text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Clear All
        </button>
      )}
    </div>
  )
}
