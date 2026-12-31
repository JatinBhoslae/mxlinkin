'use client'

import { useEffect, useState } from 'react'
import { useSocket } from './SocketProvider'
import { Bell, X, Check, MessageCircle, Users, Briefcase, ThumbsUp } from 'lucide-react'
import Link from 'next/link'

interface Notification {
  id: string
  type: string
  data: any
  read: boolean
  createdAt: string
}

export function RealtimeNotifications() {
  const { socket, isConnected } = useSocket()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    // Fetch initial notifications
    fetchNotifications()
  }, [])

  useEffect(() => {
    if (!socket || !isConnected) return

    // Listen for new notifications
    socket.on('new-notification', (notification: Notification) => {
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
      
      // Show browser notification if permitted
      if (Notification.permission === 'granted') {
        new Notification('New notification', {
          body: getNotificationText(notification),
          icon: '/icon.png',
        })
      }
    })

    // Listen for connection requests
    socket.on('connection-request', (data) => {
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: 'CONNECTION_REQUEST',
        data,
        read: false,
        createdAt: new Date().toISOString(),
      }
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
    })

    // Listen for connection accepted
    socket.on('connection-accepted', (data) => {
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: 'CONNECTION_ACCEPTED',
        data,
        read: false,
        createdAt: new Date().toISOString(),
      }
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
    })

    // Listen for new messages
    socket.on('new-message', (data) => {
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: 'NEW_MESSAGE',
        data,
        read: false,
        createdAt: new Date().toISOString(),
      }
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
    })

    // Listen for post reactions
    socket.on('post-reaction', (data) => {
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: 'NEW_REACTION',
        data,
        read: false,
        createdAt: new Date().toISOString(),
      }
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
    })

    // Listen for post comments
    socket.on('post-comment', (data) => {
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: 'NEW_COMMENT',
        data,
        read: false,
        createdAt: new Date().toISOString(),
      }
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
    })

    return () => {
      socket.off('new-notification')
      socket.off('connection-request')
      socket.off('connection-accepted')
      socket.off('new-message')
      socket.off('post-reaction')
      socket.off('post-comment')
    }
  }, [socket, isConnected])

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications')
      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications || [])
        setUnreadCount(data.notifications?.filter((n: Notification) => !n.read).length || 0)
      }
    } catch (error) {
      console.error('Error fetching notifications:', error)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'POST',
      })
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      )
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications/mark-all-read', {
        method: 'POST',
      })
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      setUnreadCount(0)
    } catch (error) {
      console.error('Error marking all as read:', error)
    }
  }

  const getNotificationText = (notification: Notification): string => {
    switch (notification.type) {
      case 'CONNECTION_REQUEST':
        return `${notification.data.fromUser?.name} wants to connect`
      case 'CONNECTION_ACCEPTED':
        return `${notification.data.user?.name} accepted your connection request`
      case 'NEW_MESSAGE':
        return `New message from ${notification.data.sender?.name}`
      case 'NEW_REACTION':
        return `${notification.data.user?.name} reacted to your post`
      case 'NEW_COMMENT':
        return `${notification.data.author?.name} commented on your post`
      case 'JOB_INVITE':
        return `You've been invited to apply for a job`
      case 'APPLICATION_REVIEWED':
        return 'Your application has been reviewed'
      default:
        return 'New notification'
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'NEW_MESSAGE':
        return <MessageCircle className="h-5 w-5 text-blue-600" />
      case 'CONNECTION_REQUEST':
      case 'CONNECTION_ACCEPTED':
        return <Users className="h-5 w-5 text-green-600" />
      case 'JOB_INVITE':
      case 'APPLICATION_REVIEWED':
        return <Briefcase className="h-5 w-5 text-purple-600" />
      case 'NEW_REACTION':
      case 'NEW_COMMENT':
        return <ThumbsUp className="h-5 w-5 text-orange-600" />
      default:
        return <Bell className="h-5 w-5 text-gray-600" />
    }
  }

  const getNotificationLink = (notification: Notification): string => {
    switch (notification.type) {
      case 'NEW_MESSAGE':
        return '/messaging'
      case 'CONNECTION_REQUEST':
      case 'CONNECTION_ACCEPTED':
        return '/network'
      case 'JOB_INVITE':
      case 'APPLICATION_REVIEWED':
        return '/applications'
      case 'NEW_REACTION':
      case 'NEW_COMMENT':
        return `/feed/${notification.data.postId}`
      default:
        return '/notifications'
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <Bell className="h-6 w-6" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 bg-red-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-20 max-h-[600px] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Mark all as read
                </button>
              )}
            </div>

            <div className="overflow-y-auto flex-1">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Bell className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                  <p>No notifications yet</p>
                </div>
              ) : (
                <div>
                  {notifications.map((notification) => (
                    <Link
                      key={notification.id}
                      href={getNotificationLink(notification)}
                      onClick={() => {
                        if (!notification.read) markAsRead(notification.id)
                        setShowDropdown(false)
                      }}
                      className={`block p-4 hover:bg-gray-50 border-b border-gray-100 transition-colors ${
                        !notification.read ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="flex-shrink-0 mt-1">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900">
                            {getNotificationText(notification)}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(notification.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {!notification.read && (
                          <div className="flex-shrink-0">
                            <div className="h-2 w-2 bg-blue-600 rounded-full" />
                          </div>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 border-t border-gray-200">
              <Link
                href="/notifications"
                onClick={() => setShowDropdown(false)}
                className="block text-center text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                View all notifications
              </Link>
            </div>
          </div>
        </>
      )}

      {!isConnected && (
        <div className="absolute right-0 mt-1 text-xs text-red-600">
          Disconnected
        </div>
      )}
    </div>
  )
}
