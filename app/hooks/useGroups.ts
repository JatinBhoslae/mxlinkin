/**
 * Groups & Communities Hooks
 * Custom hooks for managing groups, memberships, and events
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type { Group, GroupMember, GroupPost, GroupEvent } from '@/lib/groups-utils'

export interface UseGroupsOptions {
  filter?: 'all' | 'my-groups' | 'suggested'
  limit?: number
}

export interface UseGroupsReturn {
  groups: Group[]
  loading: boolean
  error: string | null
  joinGroup: (groupId: string) => Promise<void>
  leaveGroup: (groupId: string) => Promise<void>
  createGroup: (data: Partial<Group>) => Promise<Group>
  refreshGroups: () => Promise<void>
}

/**
 * useGroups Hook
 * Manages group discovery and membership
 */
export function useGroups(options: UseGroupsOptions = {}): UseGroupsReturn {
  const { data: session } = useSession()
  const { filter = 'all', limit = 20 } = options
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGroups = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/groups?filter=${filter}&limit=${limit}`)

      if (!response.ok) throw new Error('Failed to fetch groups')

      const data = await response.json()
      setGroups(data.groups)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch groups')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, filter, limit])

  useEffect(() => {
    fetchGroups()
  }, [session?.user?.id, filter])

  const joinGroup = useCallback(
    async (groupId: string) => {
      try {
        const response = await fetch(`/api/groups/${groupId}/join`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to join group')

        await fetchGroups()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to join group')
        throw err
      }
    },
    [fetchGroups])

  const leaveGroup = useCallback(
    async (groupId: string) => {
      try {
        const response = await fetch(`/api/groups/${groupId}/leave`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to leave group')

        setGroups(prev => prev.filter(g => g.id !== groupId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to leave group')
        throw err
      }
    },
    []
  )

  const createGroup = useCallback(
    async (data: Partial<Group>): Promise<Group> => {
      try {
        const response = await fetch('/api/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })

        if (!response.ok) throw new Error('Failed to create group')

        const result = await response.json()
        setGroups(prev => [result.group, ...prev])
        return result.group
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create group')
        throw err
      }
    },
    []
  )

  const refreshGroups = useCallback(async () => {
    await fetchGroups()
  }, [fetchGroups])

  return {
    groups,
    loading,
    error,
    joinGroup,
    leaveGroup,
    createGroup,
    refreshGroups
  }
}

export interface UseGroupPostsOptions {
  groupId: string
  limit?: number
}

export interface UseGroupPostsReturn {
  posts: GroupPost[]
  loading: boolean
  error: string | null
  createPost: (content: string, image?: string) => Promise<void>
  deletePost: (postId: string) => Promise<void>
  likePost: (postId: string) => Promise<void>
  pinPost: (postId: string) => Promise<void>
}

/**
 * useGroupPosts Hook
 * Manages posts within a specific group
 */
export function useGroupPosts(options: UseGroupPostsOptions): UseGroupPostsReturn {
  const { data: session } = useSession()
  const { groupId, limit = 20 } = options
  const [posts, setPosts] = useState<GroupPost[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!groupId || !session?.user?.id) return

    const fetchPosts = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/groups/${groupId}/posts?limit=${limit}`)

        if (!response.ok) throw new Error('Failed to fetch posts')

        const data = await response.json()
        setPosts(data.posts)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch posts')
      } finally {
        setLoading(false)
      }
    }

    fetchPosts()
  }, [groupId, session?.user?.id, limit])

  const createPost = useCallback(
    async (content: string, image?: string) => {
      try {
        const response = await fetch(`/api/groups/${groupId}/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, image })
        })

        if (!response.ok) throw new Error('Failed to create post')

        const data = await response.json()
        setPosts(prev => [data.post, ...prev])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create post')
        throw err
      }
    },
    [groupId])

  const deletePost = useCallback(
    async (postId: string) => {
      try {
        const response = await fetch(`/api/groups/${groupId}/posts/${postId}`, {
          method: 'DELETE'
        })

        if (!response.ok) throw new Error('Failed to delete post')

        setPosts(prev => prev.filter(p => p.id !== postId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete post')
      }
    },
    [groupId])

  const likePost = useCallback(
    async (postId: string) => {
      try {
        const response = await fetch(`/api/groups/${groupId}/posts/${postId}/like`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to like post')

        setPosts(prev =>
          prev.map(p =>
            p.id === postId
              ? {
                  ...p,
                  likeCount: p.likeCount + 1,
                  liked: true
                }
              : p
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to like post')
      }
    },
    [groupId])

  const pinPost = useCallback(
    async (postId: string) => {
      try {
        const response = await fetch(`/api/groups/${groupId}/posts/${postId}/pin`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to pin post')

        setPosts(prev =>
          prev.map(p =>
            p.id === postId
              ? {
                  ...p,
                  isPinned: !p.isPinned
                }
              : p
          )
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to pin post')
      }
    },
    [groupId])

  return {
    posts,
    loading,
    error,
    createPost,
    deletePost,
    likePost,
    pinPost
  }
}
