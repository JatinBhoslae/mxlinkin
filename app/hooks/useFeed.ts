/**
 * Feed System Hooks
 * Custom hooks for managing feed data and interactions
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type { Post, Comment } from '@/lib/feed-utils'
import { useProfileImageSyncEffect } from '@/hooks/useSyncedImage'

export interface UseFeedOptions {
  limit?: number
  type?: 'personal' | 'following' | 'trending'
}

export interface UseFeedReturn {
  posts: Post[]
  loading: boolean
  error: string | null
  hasMore: boolean
  loadMore: () => Promise<void>
  refreshFeed: () => Promise<void>
  likePost: (postId: string) => Promise<void>
  sharePost: (postId: string) => Promise<void>
  deletePost: (postId: string) => Promise<void>
}

/**
 * useFeed Hook
 * Manages personalized feed generation and interactions
 */
export function useFeed(options: UseFeedOptions = {}): UseFeedReturn {
  const { data: session } = useSession()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [offset, setOffset] = useState(0)

  const limit = options.limit || 10
  const type = options.type || 'personal'

  const fetchFeed = useCallback(
    async (newOffset: number = 0) => {
      if (!session?.user?.id) return

      try {
        setLoading(true)
        setError(null)

        const response = await fetch(
          `/api/feed?type=${type}&limit=${limit}&offset=${newOffset}`
        )

        if (!response.ok) throw new Error('Failed to fetch feed')

        const data = await response.json()
        setPosts(prev => (newOffset === 0 ? data.posts : [...prev, ...data.posts]))
        setHasMore(data.hasMore)
        setOffset(newOffset + limit)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    },
    [session?.user?.id, type, limit])

  useEffect(() => {
    fetchFeed(0)
  }, [session?.user?.id, type])

  // Re-fetch when any profile image changes so avatars stay fresh
  useProfileImageSyncEffect(useCallback(() => {
    fetchFeed(0)
  }, [fetchFeed]))

  const loadMore = useCallback(async () => {
    await fetchFeed(offset)
  }, [offset, fetchFeed])

  const refreshFeed = useCallback(async () => {
    await fetchFeed(0)
  }, [fetchFeed])

  const likePost = useCallback(
    async (postId: string) => {
      try {
        const response = await fetch(`/api/posts/${postId}/like`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to like post')

        setPosts(prev =>
          prev.map(p =>
            p.id === postId
              ? {
                  ...p,
                  likeCount: (p.likeCount || 0) + 1,
                  liked: true
                }
              : p
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to like post')
      }
    },
    []
  )

  const sharePost = useCallback(
    async (postId: string) => {
      try {
        const response = await fetch(`/api/posts/${postId}/share`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to share post')

        setPosts(prev =>
          prev.map(p =>
            p.id === postId
              ? {
                  ...p,
                  shareCount: (p.shareCount || 0) + 1
                }
              : p
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to share post')
      }
    },
    []
  )

  const deletePost = useCallback(
    async (postId: string) => {
      try {
        const response = await fetch(`/api/posts/${postId}`, {
          method: 'DELETE'
        })

        if (!response.ok) throw new Error('Failed to delete post')

        setPosts(prev => prev.filter(p => p.id !== postId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete post')
      }
    },
    []
  )

  return {
    posts,
    loading,
    error,
    hasMore,
    loadMore,
    refreshFeed,
    likePost,
    sharePost,
    deletePost
  }
}

export interface UseCommentsOptions {
  postId: string
  limit?: number
}

export interface UseCommentsReturn {
  comments: Comment[]
  loading: boolean
  error: string | null
  addComment: (content: string) => Promise<void>
  deleteComment: (commentId: string) => Promise<void>
  likeComment: (commentId: string) => Promise<void>
  replyToComment: (commentId: string, content: string) => Promise<void>
}

/**
 * useComments Hook
 * Manages comments for a specific post
 */
export function useComments(options: UseCommentsOptions): UseCommentsReturn {
  const { data: session } = useSession()
  const { postId, limit = 10 } = options
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!postId || !session?.user?.id) return

    const fetchComments = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/feed/${postId}/comments`)

        if (!response.ok) throw new Error('Failed to fetch comments')

        const data = await response.json()
        setComments(Array.isArray(data) ? data : data.comments || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchComments()
  }, [postId, session?.user?.id, limit])

  const addComment = useCallback(
    async (content: string) => {
      if (!session?.user?.id) return

      try {
        const response = await fetch(`/api/feed/${postId}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content })
        })

        if (!response.ok) throw new Error('Failed to add comment')

        const createdComment = await response.json()
        setComments(prev => [createdComment, ...prev])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to add comment')
        throw err
      }
    },
    [postId, session?.user?.id])

  const deleteComment = useCallback(
    async (commentId: string) => {
      try {
        const response = await fetch(`/api/feed/comments/${commentId}`, {
          method: 'DELETE'
        })

        if (!response.ok) throw new Error('Failed to delete comment')

        setComments(prev => prev.filter(c => c.id !== commentId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete comment')
      }
    },
    [])

  const likeComment = useCallback(
    async (commentId: string) => {
      try {
        const response = await fetch(`/api/feed/${postId}/comments/${commentId}/actions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'like' }),
        })

        if (!response.ok) throw new Error('Failed to like comment')

        setComments(prev =>
          prev.map(c =>
            c.id === commentId
              ? {
                  ...c,
                  likeCount: (c.likeCount || 0) + 1,
                  liked: true
                }
              : c
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to like comment')
      }
    },
    [postId])

  const replyToComment = useCallback(
    async (commentId: string, content: string) => {
      try {
        const response = await fetch(`/api/feed/${postId}/comments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, parentId: commentId })
        })

        if (!response.ok) throw new Error('Failed to reply to comment')

        const replyData = await response.json()
        setComments(prev =>
          prev.map(c =>
            c.id === commentId
              ? {
                  ...c,
                  replies: [...(c.replies || []), replyData]
                }
              : c
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to reply to comment')
        throw err
      }
    },
    [postId])

  return {
    comments,
    loading,
    error,
    addComment,
    deleteComment,
    likeComment,
    replyToComment
  }
}
