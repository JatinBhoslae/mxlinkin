/**
 * Real-time Chat & Messaging Hooks
 * WebSocket, typing indicators, read receipts, reactions, search
 */

'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import type { Message, Conversation, TypingIndicator, ReadReceipt, MessageStats } from '@/lib/chat-messaging-utils'
import { sortConversations, calculateMessageStats } from '@/lib/chat-messaging-utils'

/**
 * useRealTimeMessages Hook
 * Real-time message streaming with WebSocket
 */
export function useRealTimeMessages(conversationId: string) {
  const { data: session } = useSession()
  const [messages, setMessages] = useState<Message[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const fetchMessages = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch(`/api/messaging/conversations/${conversationId}/messages`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch messages')
      setMessages(data.messages || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, conversationId])

  useEffect(() => {
    fetchMessages()
  }, [fetchMessages])

  const connect = useCallback(() => {
    if (!session?.user?.id || !conversationId) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const wsUrl = `${protocol}//${window.location.host}/api/messaging/ws?conversationId=${conversationId}`

    try {
      const ws = new WebSocket(wsUrl)

      ws.onopen = () => {
        setIsConnected(true)
        ws.send(JSON.stringify({ type: 'auth', userId: session.user?.id }))
      }

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          if (message.type === 'message') {
            setMessages((prev) => [...prev, message.data])
          } else if (message.type === 'message_updated') {
            setMessages((prev) =>
              prev.map((m) => (m.id === message.data.id ? message.data : m))
            )
          } else if (message.type === 'message_deleted') {
            setMessages((prev) => prev.filter((m) => m.id !== message.data.id))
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
        reconnectTimeoutRef.current = setTimeout(connect, 3000)
      }

      wsRef.current = ws
    } catch (err) {
      console.error('WebSocket connection error:', err)
      reconnectTimeoutRef.current = setTimeout(connect, 3000)
    }
  }, [session?.user?.id, conversationId])

  useEffect(() => {
    connect()
    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current)
      if (wsRef.current) wsRef.current.close()
    }
  }, [connect])

  const sendMessage = useCallback(
    async (content: string, type: string = 'text') => {
      try {
        const res = await fetch(`/api/messaging/conversations/${conversationId}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, type })
        })
        if (!res.ok) throw new Error('Failed to send message')
        const data = await res.json()
        setMessages((prev) => [...prev, data.message])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [conversationId])

  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      try {
        const res = await fetch(`/api/messaging/messages/${messageId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content })
        })
        if (!res.ok) throw new Error('Failed to edit message')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    []
  )

  const deleteMessage = useCallback(
    async (messageId: string) => {
      try {
        const res = await fetch(`/api/messaging/messages/${messageId}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete message')
        setMessages((prev) => prev.filter((m) => m.id !== messageId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    []
  )

  return {
    messages,
    isConnected,
    loading,
    error,
    sendMessage,
    editMessage,
    deleteMessage
  }
}
/**
 * useConversations Hook
 * Manage user conversations
 */
export function useConversations() {
  const { data: session } = useSession()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [stats, setStats] = useState<MessageStats>({
    totalMessages: 0,
    totalConversations: 0,
    averageResponseTime: 0,
    mostActiveConversation: '',
    totalAttachments: 0,
    storageUsed: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchConversations = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch('/api/messaging/conversations')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch conversations')
      const sorted = sortConversations(data.conversations || [])
      setConversations(sorted)
      setStats(calculateMessageStats([], sorted))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  const createConversation = useCallback(
    async (participantIds: string[]) => {
      try {
        const res = await fetch('/api/messaging/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ participantIds })
        })
        if (!res.ok) throw new Error('Failed to create conversation')
        await fetchConversations()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchConversations])

  const pinConversation = useCallback(
    async (conversationId: string) => {
      try {
        const res = await fetch(`/api/messaging/conversations/${conversationId}/pin`, {
          method: 'POST'
        })
        if (!res.ok) throw new Error('Failed to pin conversation')
        await fetchConversations()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchConversations])

  const muteConversation = useCallback(
    async (conversationId: string) => {
      try {
        const res = await fetch(`/api/messaging/conversations/${conversationId}/mute`, {
          method: 'POST'
        })
        if (!res.ok) throw new Error('Failed to mute conversation')
        await fetchConversations()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchConversations])

  useEffect(() => {
    fetchConversations()
  }, [fetchConversations])

  return {
    conversations,
    stats,
    loading,
    error,
    createConversation,
    pinConversation,
    muteConversation,
    refreshConversations: fetchConversations
  }
}

/**
 * useTypingIndicator Hook
 * Show when user is typing
 */
export function useTypingIndicator(conversationId: string) {
  const { data: session } = useSession()
  const [typingUsers, setTypingUsers] = useState<TypingIndicator[]>([])
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const sendTypingIndicator = useCallback(() => {
    if (!session?.user?.id) return

    fetch(`/api/messaging/conversations/${conversationId}/typing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: session.user.id })
    }).catch((err) => console.error('Failed to send typing indicator:', err))
  }, [session?.user?.id, conversationId])

  const handleTyping = useCallback(() => {
    sendTypingIndicator()

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      setTypingUsers((prev) =>
        prev.filter((u) => u.userId !== session?.user?.id)
      )
    }, 3000)
  }, [sendTypingIndicator, session?.user?.id])

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    }
  }, [])

  return { typingUsers, handleTyping }
}

/**
 * useMessageReactions Hook
 * Add reactions to messages
 */
export function useMessageReactions(messageId: string) {
  const { data: session } = useSession()
  const [reactions, setReactions] = useState<any[]>([])

  const addReaction = useCallback(
    async (emoji: string) => {
      try {
        const res = await fetch(`/api/messaging/messages/${messageId}/reactions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emoji })
        })
        if (!res.ok) throw new Error('Failed to add reaction')
        const data = await res.json()
        setReactions(data.reactions || [])
      } catch (err) {
        console.error('Failed to add reaction:', err)
      }
    },
    [messageId])

  const removeReaction = useCallback(
    async (emoji: string) => {
      try {
        const res = await fetch(`/api/messaging/messages/${messageId}/reactions/${emoji}`, {
          method: 'DELETE'
        })
        if (!res.ok) throw new Error('Failed to remove reaction')
        const data = await res.json()
        setReactions(data.reactions || [])
      } catch (err) {
        console.error('Failed to remove reaction:', err)
      }
    },
    [messageId])

  return { reactions, addReaction, removeReaction }
}
