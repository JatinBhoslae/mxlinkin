'use client'

import { useEffect, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import io, { Socket } from 'socket.io-client'
import { getClientSocketBaseUrl } from '@/lib/socket-config'

type SocketEvent = 
  | 'user:online'
  | 'user:offline'
  | 'user-typing'
  | 'user-stopped-typing'
  | 'message:new'
  | 'message:marked-read'
  | 'notification:new'
  | 'notification:marked-read'
  | 'notification:badge-update'
  | 'notification:deleted'
  | 'notifications:all-marked-read'
  | 'call:offer'
  | 'call:answer'
  | 'call:ice-candidate'
  | 'call:rejected'
  | 'feed:update'
  | 'error'

interface UseSocketReturn {
  socket: Socket | null
  isConnected: boolean
  emit: (event: string, data?: any) => void
  on: (event: SocketEvent, callback: (data: any) => void) => void
  off: (event: SocketEvent) => void
}

export function useSocket(): UseSocketReturn {
  const { data: session } = useSession()
  const socketRef = useRef<Socket | null>(null)
  const connectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Initialize socket connection
  useEffect(() => {
    if (!session?.user?.id) return

    console.log('🔌 Initializing Socket.io connection...')

    // Connect to Socket.io server
    socketRef.current = io(getClientSocketBaseUrl(), {
      path: '/api/socketio',
      addTrailingSlash: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      auth: {
        userId: session.user.id,
        token: session.user.name,
      },
      transports: ['websocket'],
    })

    // Handle null socket gracefully (e.g., in test environments)
    if (!socketRef.current) {
      console.warn('Socket.io connection failed to initialize')
      return
    }

    // Connection established
    socketRef.current.on('connect', () => {
      console.log('✅ Socket.io connected:', socketRef.current!.id)
      if (session?.user?.id) {
        socketRef.current!.emit('join', session.user.id)
      }
    })

    // Connection errors
    socketRef.current.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error)
    })

    // Disconnection
    socketRef.current.on('disconnect', (reason) => {
      console.log('⚠️ Socket disconnected:', reason)
    })

    return () => {
      if (socketRef.current) {
        if (session?.user?.id) {
          socketRef.current.emit('leave', session.user.id)
        }
        socketRef.current.disconnect()
        socketRef.current = null
      }
      if (connectTimeoutRef.current) {
        clearTimeout(connectTimeoutRef.current)
      }
    }
  }, [session?.user?.id])

  const emit = useCallback((event: string, data?: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data)
    } else {
      console.warn('Socket not connected, queuing event:', event)
    }
  }, [])

  const on = useCallback((event: SocketEvent, callback: (data: any) => void) => {
    if (socketRef.current) {
      socketRef.current.on(event, callback)
    }
  }, [])

  const off = useCallback((event: SocketEvent) => {
    if (socketRef.current) {
      socketRef.current.off(event)
    }
  }, [])

  return {
    socket: socketRef.current,
    isConnected: socketRef.current?.connected ?? false,
    emit,
    on,
    off,
  }
}

// Hook for messaging
export function useMessaging() {
  const { socket, emit, on } = useSocket()

  const sendMessage = useCallback(
    (conversationId: string, content: string, userId: string) => {
      emit('message:send', { conversationId, content, userId })
    },
    [emit]
  )

  const subscribeToMessages = useCallback(
    (conversationId: string, onNewMessage: (message: any) => void) => {
      emit('join-conversation', conversationId)
      on('message:new', onNewMessage)
      return () => emit('leave-conversation', conversationId)
    },
    [emit, on]
  )

  const markMessageAsRead = useCallback(
    (messageId: string, userId: string) => {
      emit('message:read', { messageId, userId })
    },
    [emit]
  )

  const sendTypingIndicator = useCallback(
    (conversationId: string, userId: string, userName: string) => {
      emit('typing', { conversationId, userId, userName })
    },
    [emit]
  )

  const stopTypingIndicator = useCallback(
    (conversationId: string, userId: string) => {
      emit('stop-typing', { conversationId, userId })
    },
    [emit]
  )

  return {
    sendMessage,
    subscribeToMessages,
    markMessageAsRead,
    sendTypingIndicator,
    stopTypingIndicator,
  }
}

// Hook for notifications
export function useNotifications() {
  const { socket, emit, on, off } = useSocket()
  const { data: session } = useSession()

  useEffect(() => {
    if (session?.user?.id) {
      emit('notification:subscribe', session.user.id)
    }
  }, [session?.user?.id, emit])

  const subscribeToNotifications = useCallback(
    (onNewNotification: (notification: any) => void) => {
      on('notification:new', onNewNotification)
      return () => off('notification:new')
    },
    [on, off]
  )

  const sendNotification = useCallback(
    (userId: string, type: string, title: string, message: string) => {
      emit('notification:send', { userId, type, title, message })
    },
    [emit]
  )

  const markNotificationAsRead = useCallback(
    (notificationId: string) => {
      emit('notification:read', notificationId)
    },
    [emit]
  )

  return {
    subscribeToNotifications,
    sendNotification,
    markNotificationAsRead,
  }
}

// Hook for feed/presence
export function useFeed() {
  const { socket, emit, on, off } = useSocket()

  useEffect(() => {
    emit('feed:subscribe')
  }, [emit])

  const subscribeFeedUpdates = useCallback(
    (onUpdate: (data: any) => void) => {
      on('feed:update', onUpdate)
      return () => off('feed:update')
    },
    [on, off]
  )

  const createPost = useCallback(
    (postData: any) => {
      emit('post:created', postData)
    },
    [emit]
  )

  const addReaction = useCallback(
    (postId: string, userId: string, reactionType: string) => {
      emit('post:reaction', { postId, userId, reactionType })
    },
    [emit]
  )

  return {
    subscribeFeedUpdates,
    createPost,
    addReaction,
  }
}

// Hook for presence
export function usePresence() {
  const { socket, emit, on, off } = useSocket()
  const { data: session } = useSession()

  const subscribePresence = useCallback(
    (onUserOnline: (data: any) => void, onUserOffline: (data: any) => void) => {
      on('user:online', onUserOnline)
      on('user:offline', onUserOffline)
      return () => {
        off('user:online')
        off('user:offline')
      }
    },
    [on, off]
  )

  const setPresence = useCallback(
    (status: 'online' | 'offline' | 'away') => {
      if (session?.user?.id) {
        emit('presence:update', {
          userId: session.user.id,
          status,
          lastSeen: new Date(),
        })
      }
    },
    [emit, session?.user?.id]
  )

  return {
    subscribePresence,
    setPresence,
  }
}
