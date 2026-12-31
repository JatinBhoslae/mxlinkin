/**
 * useSearchMessages Hook
 * Full-text search in messages with filtering
 */

'use client'

import { useState, useCallback } from 'react'
import type { Message, SearchResult } from '@/lib/chat-messaging-utils'
import { filterConversations } from '@/lib/chat-messaging-utils'

interface SearchOptions {
  conversationId?: string
  from?: string
  hasAttachments?: boolean
  dateFrom?: Date
  dateTo?: Date
  sortBy?: 'relevance' | 'date'
}

export function useSearchMessages() {
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = useCallback(async (query: string, options: SearchOptions = {}) => {
    if (!query.trim()) {
      setResults([])
      return
    }

    try {
      setLoading(true)
      const params = new URLSearchParams()
      params.set('q', query)
      if (options.conversationId) params.set('conversationId', options.conversationId)
      if (options.from) params.set('from', options.from)
      if (options.hasAttachments) params.set('hasAttachments', 'true')
      if (options.dateFrom) params.set('dateFrom', options.dateFrom.toISOString())
      if (options.dateTo) params.set('dateTo', options.dateTo.toISOString())
      if (options.sortBy) params.set('sortBy', options.sortBy)

      const res = await fetch(`/api/messaging/search?${params}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Search failed')
      const results = (data.messages || []).map((message: any) => ({
        messages: [message],
        conversationId: message.conversation?.id || message.conversationId || '',
        highlightedContent: message.content
      }))
      setResults(results)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const clearSearch = useCallback(() => {
    setResults([])
    setError(null)
  }, [])

  return { results, loading, error, search, clearSearch }
}

/**
 * useMessageComposer Hook
 * Rich message composition with mentions, hashtags, formatting
 */
export function useMessageComposer() {
  const [content, setContent] = useState('')
  const [mentions, setMentions] = useState<string[]>([])
  const [hashtags, setHashtags] = useState<string[]>([])
  const [attachments, setAttachments] = useState<File[]>([])
  const [formatting, setFormatting] = useState<{
    bold?: boolean
    italic?: boolean
    code?: boolean
  }>({})

  const updateContent = useCallback((text: string) => {
    setContent(text)

    // Extract mentions
    const mentionRegex = /@(\w+)/g
    const foundMentions = Array.from(text.matchAll(mentionRegex)).map(
      (match) => match[1]
    )
    setMentions(foundMentions)

    // Extract hashtags
    const hashtagRegex = /#(\w+)/g
    const foundHashtags = Array.from(text.matchAll(hashtagRegex)).map(
      (match) => match[1]
    )
    setHashtags(foundHashtags)
  }, [])

  const addAttachment = useCallback((file: File) => {
    if (attachments.length < 10) {
      setAttachments((prev) => [...prev, file])
    }
  }, [attachments.length])

  const removeAttachment = useCallback((index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const clearComposer = useCallback(() => {
    setContent('')
    setMentions([])
    setHashtags([])
    setAttachments([])
    setFormatting({})
  }, [])

  const getComposedMessage = useCallback(
    async () => {
      const formData = new FormData()
      formData.set('content', content)
      formData.set('mentions', JSON.stringify(mentions))
      formData.set('hashtags', JSON.stringify(hashtags))
      formData.set('formatting', JSON.stringify(formatting))

      attachments.forEach((file) => {
        formData.append('attachments', file)
      })

      return formData
    },
    [content, mentions, hashtags, formatting, attachments])

  return {
    content,
    mentions,
    hashtags,
    attachments,
    formatting,
    updateContent,
    addAttachment,
    removeAttachment,
    clearComposer,
    getComposedMessage,
    characterCount: content.length
  }
}

/**
 * useReadReceipts Hook
 * Track message read status
 */
export function useReadReceipts(conversationId: string) {
  const [readReceipts, setReadReceipts] = useState<Record<string, string[]>>({})
  const [loading, setLoading] = useState(false)

  const fetchReadReceipts = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(
        `/api/messaging/conversations/${conversationId}/read-receipts`
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setReadReceipts(data.receipts || {})
    } catch (err) {
      console.error('Failed to fetch read receipts:', err)
    } finally {
      setLoading(false)
    }
  }, [conversationId])

  const markAsRead = useCallback(
    async (messageId: string) => {
      try {
        await fetch(`/api/messaging/messages/${messageId}/read`, {
          method: 'POST'
        })
        setReadReceipts((prev) => ({
          ...prev,
          [messageId]: [...(prev[messageId] || [])]
        }))
      } catch (err) {
        console.error('Failed to mark as read:', err)
      }
    },
    []
  )

  return { readReceipts, loading, fetchReadReceipts, markAsRead }
}

/**
 * useThreads Hook
 * Manage message threads
 */
export function useThreads(conversationId: string) {
  const [threads, setThreads] = useState<Record<string, any[]>>({})
  const [expandedThreads, setExpandedThreads] = useState<Set<string>>(new Set())

  const fetchThread = useCallback(async (messageId: string) => {
    try {
      const res = await fetch(
        `/api/messaging/messages/${messageId}/thread`
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setThreads((prev) => ({
        ...prev,
        [messageId]: data.thread || []
      }))
    } catch (err) {
      console.error('Failed to fetch thread:', err)
    }
  }, [])

  const toggleThreadExpanded = useCallback((messageId: string) => {
    setExpandedThreads((prev) => {
      const next = new Set(prev)
      if (next.has(messageId)) {
        next.delete(messageId)
      } else {
        next.add(messageId)
      }
      return next
    })
  }, [])

  const replyInThread = useCallback(
    async (messageId: string, content: string) => {
      try {
        const res = await fetch(
          `/api/messaging/messages/${messageId}/reply`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content })
          }
        )
        if (!res.ok) throw new Error('Failed to reply in thread')
        await fetchThread(messageId)
      } catch (err) {
        console.error('Failed to reply in thread:', err)
      }
    },
    [fetchThread])

  return {
    threads,
    expandedThreads,
    fetchThread,
    toggleThreadExpanded,
    replyInThread
  }
}
