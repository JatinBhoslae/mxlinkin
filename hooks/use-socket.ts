'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { useSession } from 'next-auth/react'
import type { EmojiType } from '@/components/emoji-reactions'
import { getClientSocketBaseUrl } from '@/lib/socket-config'

interface UseSocketOptions {
  onMessageReceived?: (message: any) => void
  onTyping?: (data: any) => void
  onStopTyping?: (data: any) => void
  onUserOnline?: (userId: string) => void
  onUserOffline?: (userId: string) => void
  onReadReceipt?: (data: any) => void
  onNotification?: (notification: any) => void
}

export function useSocket(options: UseSocketOptions = {}) {
  const socketRef = useRef<Socket | null>(null)
  const { data: session } = useSession()

  useEffect(() => {
    if (!session?.user?.id) return

    // Initialize socket connection
    const socket = io(getClientSocketBaseUrl(), {
      path: '/api/socketio',
      addTrailingSlash: false,
      auth: {
        userId: session.user.id,
        token: session.user.id, // In production, use proper JWT token
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      transports: ['websocket'],
    })

    socketRef.current = socket

    // Connection events
    socket.on('connect', () => {
      console.log('Connected to WebSocket')
      socket.emit('subscribe_notifications')
    })

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket')
    })

    socket.on('connect_error', (error) => {
      console.error('WebSocket connect error:', {
        message: error.message,
        description: (error as any).description,
        context: (error as any).context,
      })
    })

    // Message events
    socket.on('new_message', (message) => {
      options.onMessageReceived?.(message)
    })

    socket.on('message_sent', (data) => {
      console.log('Message sent:', data)
    })

    socket.on('messages_read', (data) => {
      options.onReadReceipt?.(data)
    })

    // Typing indicators
    socket.on('user_typing', (data) => {
      options.onTyping?.(data)
    })

    socket.on('user_stop_typing', (data) => {
      options.onStopTyping?.(data)
    })

    // Presence
    socket.on('user_online', (data) => {
      options.onUserOnline?.(data.userId)
    })

    socket.on('user_offline', (data) => {
      options.onUserOffline?.(data.userId)
    })

    // Notifications
    socket.on('notification', (notification) => {
      options.onNotification?.(notification)
    })

    return () => {
      socket.disconnect()
    }
  }, [session?.user?.id, options])

  const sendMessage = useCallback(
    (recipientId: string, content: string, conversationId?: string) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit('send_message', {
          recipientId,
          content,
          conversationId,
        })
      }
    },
    []
  )

  const markRead = useCallback((messageIds: string[]) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('mark_read', { messageIds })
    }
  }, [])

  const sendTyping = useCallback((recipientId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('typing', { recipientId })
    }
  }, [])

  const sendStopTyping = useCallback((recipientId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('stop_typing', { recipientId })
    }
  }, [])

  const getOnlineUsers = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('request_online_users')
    }
  }, [])

  return {
    socket: socketRef.current,
    sendMessage,
    markRead,
    sendTyping,
    sendStopTyping,
    getOnlineUsers,
    isConnected: socketRef.current?.connected ?? false,
  }
}

// Live streaming hook with real-time features
export function useLiveStream(streamId: string) {
  const socketRef = useRef<Socket | null>(null)
  const { data: session } = useSession()
  const [viewerCount, setViewerCount] = useState(0)
  const [messages, setMessages] = useState<any[]>([])
  const [reactions, setReactions] = useState<Array<{ emoji: EmojiType; userId: string }>>([])
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!session?.user?.id || !streamId) return

    // Initialize socket connection for live streaming
    const socket = io(getClientSocketBaseUrl(), {
      path: '/api/socketio',
      addTrailingSlash: false,
      auth: {
        userId: session.user.id,
      },
      transports: ['websocket'],
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setIsConnected(true)
      console.log('Connected to live stream:', streamId)
      
      // Join the stream room
      if (session?.user?.id) {
        // Extract stream type from streamId (e.g., "event-123" -> "event")
        const streamType = streamId.split('-')[0]
        
        socket.emit('join-stream', { 
          streamId, 
          userId: session.user.id,
          userName: session.user.name || 'Anonymous',
          streamType
        })
      }
    })

    socket.on('disconnect', () => {
      setIsConnected(false)
      console.log('Disconnected from live stream')
    })

    // Listen for viewer count updates
    socket.on('viewer-count', ({ count }) => {
      setViewerCount(count)
    })

    // Listen for chat messages
    socket.on('chat-message', (message) => {
      setMessages((prev) => [...prev, message])
    })

    // Listen for emoji reactions
    socket.on('emoji-reaction', ({ emoji, userId }) => {
      setReactions((prev) => [...prev, { emoji, userId }])
    })

    // Listen for stream status updates
    socket.on('stream-status', ({ status }) => {
      console.log('Stream status:', status)
    })

    return () => {
      // Leave the stream room on unmount
      if (session?.user?.id) {
        socket.emit('leave-stream', { 
          streamId, 
          userId: session.user.id 
        })
      }
      socket.disconnect()
    }
  }, [session?.user?.id, streamId])

  const sendMessage = useCallback(
    (message: string) => {
      if (socketRef.current?.connected && session?.user) {
        socketRef.current.emit('chat-message', {
          streamId,
          message,
          userId: session.user.id,
          userName: session.user.name || 'Anonymous',
        })
      }
    },
    [streamId, session?.user]
  )

  const updateStreamStatus = useCallback(
    (status: string) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit('stream-status', { streamId, status })
      }
    },
    [streamId]
  )

  const sendReaction = useCallback(
    (emoji: EmojiType) => {
      if (socketRef.current?.connected && session?.user?.id) {
        socketRef.current.emit('emoji-reaction', {
          streamId,
          emoji,
          userId: session.user.id,
        })
      }
    },
    [streamId, session?.user?.id]
  )

  return {
    isConnected,
    viewerCount,
    messages,
    reactions,
    sendMessage,
    sendReaction,
    updateStreamStatus,
  }
}
