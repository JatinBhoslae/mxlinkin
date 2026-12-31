/**
 * Messaging System Hooks
 * Custom hooks for managing messages and conversations
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type { Message, Conversation } from '@/lib/messaging-utils'
import { useProfileImageSyncEffect } from '@/hooks/useSyncedImage'

export interface UseMessagingOptions {
  conversationId: string
}

export interface UseMessagingReturn {
  messages: Message[]
  loading: boolean
  error: string | null
  sending: boolean
  sendMessage: (content: string) => Promise<void>
  deleteMessage: (messageId: string) => Promise<void>
  editMessage: (messageId: string, content: string) => Promise<void>
  markAsRead: (messageIds: string[]) => Promise<void>
}

/**
 * useMessaging Hook
 * Manages messages in a specific conversation
 */
export function useMessaging(options: UseMessagingOptions): UseMessagingReturn {
  const { data: session } = useSession()
  const { conversationId } = options
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!conversationId || !session?.user?.id) return

    const fetchMessages = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/conversations/${conversationId}/messages`)

        if (!response.ok) throw new Error('Failed to fetch messages')

        const data = await response.json()
        setMessages(data.messages)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchMessages()

    // Poll for new messages every 2 seconds
    const interval = setInterval(fetchMessages, 2000)
    return () => clearInterval(interval)
  }, [conversationId, session?.user?.id])

  const sendMessage = useCallback(
    async (content: string) => {
      if (!session?.user?.id || !content.trim()) return

      try {
        setSending(true)
        setError(null)

        const response = await fetch(`/api/conversations/${conversationId}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: content.trim() })
        })

        if (!response.ok) throw new Error('Failed to send message')

        const data = await response.json()
        setMessages(prev => [...prev, data.message])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to send message')
        throw err
      } finally {
        setSending(false)
      }
    },
    [conversationId, session?.user?.id])

  const deleteMessage = useCallback(
    async (messageId: string) => {
      try {
        const response = await fetch(
          `/api/conversations/${conversationId}/messages/${messageId}`,
          {
            method: 'DELETE'
          }
        )

        if (!response.ok) throw new Error('Failed to delete message')

        setMessages(prev => prev.filter(m => m.id !== messageId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete message')
      }
    },
    [conversationId])

  const editMessage = useCallback(
    async (messageId: string, content: string) => {
      try {
        const response = await fetch(
          `/api/conversations/${conversationId}/messages/${messageId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content })
          }
        )

        if (!response.ok) throw new Error('Failed to edit message')

        const data = await response.json()
        setMessages(prev =>
          prev.map(m => (m.id === messageId ? data.message : m))
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to edit message')
      }
    },
    [conversationId])

  const markAsRead = useCallback(
    async (messageIds: string[]) => {
      try {
        const response = await fetch(
          `/api/conversations/${conversationId}/messages/read`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messageIds })
          }
        )

        if (!response.ok) throw new Error('Failed to mark messages as read')

        setMessages(prev =>
          prev.map(m =>
            messageIds.includes(m.id) ? { ...m, read: true } : m
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to mark messages as read')
      }
    },
    [conversationId])

  return {
    messages,
    loading,
    error,
    sending,
    sendMessage,
    deleteMessage,
    editMessage,
    markAsRead
  }
}

export interface UseConversationsOptions {
  limit?: number
}

export interface UseConversationsReturn {
  conversations: Conversation[]
  loading: boolean
  error: string | null
  refreshConversations: () => Promise<void>
  createConversation: (participantId: string) => Promise<Conversation>
  deleteConversation: (conversationId: string) => Promise<void>
  archiveConversation: (conversationId: string) => Promise<void>
  pinConversation: (conversationId: string) => Promise<void>
}

/**
 * useConversations Hook
 * Manages user's conversations list
 */
export function useConversations(
  options: UseConversationsOptions = {}
): UseConversationsReturn {
  const { data: session } = useSession()
  const { limit = 50 } = options
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchConversations = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/conversations?limit=${limit}`)

      if (!response.ok) throw new Error('Failed to fetch conversations')

      const data = await response.json()
      setConversations(data.conversations)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, limit])

  useEffect(() => {
    fetchConversations()
  }, [session?.user?.id])

  // Re-fetch when any profile image changes so conversation avatars stay fresh
  useProfileImageSyncEffect(fetchConversations)

  const refreshConversations = useCallback(async () => {
    await fetchConversations()
  }, [fetchConversations])

  const createConversation = useCallback(
    async (participantId: string): Promise<Conversation> => {
      try {
        const response = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ participantId })
        })

        if (!response.ok) throw new Error('Failed to create conversation')

        const data = await response.json()
        setConversations(prev => [data.conversation, ...prev])
        return data.conversation
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create conversation')
        throw err
      }
    },
    []
  )

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      try {
        const response = await fetch(`/api/conversations/${conversationId}`, {
          method: 'DELETE'
        })

        if (!response.ok) throw new Error('Failed to delete conversation')

        setConversations(prev => prev.filter(c => c.id !== conversationId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete conversation')
      }
    },
    []
  )

  const archiveConversation = useCallback(
    async (conversationId: string) => {
      try {
        const response = await fetch(`/api/conversations/${conversationId}/archive`, {
          method: 'PATCH'
        })

        if (!response.ok) throw new Error('Failed to archive conversation')

        setConversations(prev =>
          prev.map(c =>
            c.id === conversationId ? { ...c, isMuted: true } : c
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to archive conversation')
      }
    },
    []
  )

  const pinConversation = useCallback(
    async (conversationId: string) => {
      try {
        const response = await fetch(`/api/conversations/${conversationId}/pin`, {
          method: 'PATCH'
        })

        if (!response.ok) throw new Error('Failed to pin conversation')

        setConversations(prev =>
          prev.map(c =>
            c.id === conversationId ? { ...c, isPinned: !c.isPinned } : c
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to pin conversation')
      }
    },
    []
  )

  return {
    conversations,
    loading,
    error,
    refreshConversations,
    createConversation,
    deleteConversation,
    archiveConversation,
    pinConversation
  }
}
