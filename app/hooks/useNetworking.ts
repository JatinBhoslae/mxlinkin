'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import {
  Connection,
  ConnectionInvitation,
  NetworkStatistics,
  ConnectionRecommendation
} from '@/lib/networking-utils'
import { useProfileImageSyncEffect } from '@/hooks/useSyncedImage'

interface HookResult<T> {
  data: T | null
  loading: boolean
  error: Error | null
}

/**
 * useConnections - Fetch and manage user connections
 */
export function useConnections(options?: { userId?: string }) {
  const { data: session } = useSession()
  const [connections, setConnections] = useState<Connection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const userId = options?.userId || session?.user?.id

  const fetchConnections = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/network/connections?userId=${userId}`)
      if (!response.ok) throw new Error('Failed to fetch connections')
      const data = await response.json()
      setConnections(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [userId])

  const addConnection = useCallback(
    async (connectedUserId: string): Promise<void> => {
      try {
        const response = await fetch('/api/network/connections', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ connectedUserId })
        })
        if (!response.ok) throw new Error('Failed to add connection')
        await fetchConnections()
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    [fetchConnections])

  const removeConnection = useCallback(async (connectionId: string): Promise<void> => {
    try {
      const response = await fetch(`/api/network/connections/${connectionId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to remove connection')
      setConnections(prev => prev.filter(c => c.id !== connectionId))
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      throw error
    }
  }, [])

  useEffect(() => {
    fetchConnections()
  }, [fetchConnections])

  // Re-fetch when any profile image changes so connection avatars stay fresh
  useProfileImageSyncEffect(fetchConnections)

  return {
    data: connections,
    loading,
    error,
    refreshConnections: fetchConnections,
    addConnection,
    removeConnection
  }
}

/**
 * useInvitations - Manage connection invitations
 */
export function useInvitations(options?: { userId?: string }) {
  const { data: session } = useSession()
  const [receivedInvitations, setReceivedInvitations] = useState<ConnectionInvitation[]>([])
  const [sentInvitations, setSentInvitations] = useState<ConnectionInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const userId = options?.userId || session?.user?.id

  const fetchInvitations = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const [receivedRes, sentRes] = await Promise.all([
        fetch(`/api/network/invitations?type=received&userId=${userId}`),
        fetch(`/api/network/invitations?type=sent&userId=${userId}`),
      ])

      if (!receivedRes.ok || !sentRes.ok) throw new Error('Failed to fetch invitations')

      const [received, sent] = await Promise.all([
        receivedRes.json(),
        sentRes.json(),
      ])

      setReceivedInvitations(received)
      setSentInvitations(sent)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [userId])

  const sendInvitation = useCallback(
    async (recipientId: string, message?: string): Promise<void> => {
      try {
        const response = await fetch('/api/network/invitations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipientId, message })
        })
        if (!response.ok) throw new Error('Failed to send invitation')
        await fetchInvitations()
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    [fetchInvitations])

  const acceptInvitation = useCallback(async (invitationId: string): Promise<void> => {
    try {
      const response = await fetch(`/api/network/invitations/${invitationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'accepted' })
      })
      if (!response.ok) throw new Error('Failed to accept invitation')
      await fetchInvitations()
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      throw error
    }
  }, [fetchInvitations])

  const declineInvitation = useCallback(async (invitationId: string): Promise<void> => {
    try {
      const response = await fetch(`/api/network/invitations/${invitationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'declined' })
      })
      if (!response.ok) throw new Error('Failed to decline invitation')
      await fetchInvitations()
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      throw error
    }
  }, [fetchInvitations])

  useEffect(() => {
    fetchInvitations()
  }, [fetchInvitations])

  return {
    receivedInvitations,
    sentInvitations,
    loading,
    error,
    refreshInvitations: fetchInvitations,
    sendInvitation,
    acceptInvitation,
    declineInvitation
  }
}

/**
 * useNetworkStats - Get network statistics
 */
export function useNetworkStats(options?: { userId?: string }): HookResult<NetworkStatistics> & {
  refreshStats: () => Promise<void>
} {
  const { data: session } = useSession()
  const [stats, setStats] = useState<NetworkStatistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const userId = options?.userId || session?.user?.id

  const fetchStats = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/network/statistics?userId=${userId}`)
      if (!response.ok) throw new Error('Failed to fetch statistics')
      const data = await response.json()
      setStats(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [userId])

  const refreshStats = useCallback(async () => {
    await fetchStats()
  }, [fetchStats])

  useEffect(() => {
    fetchStats()
  }, [fetchStats])

  return {
    data: stats,
    loading,
    error,
    refreshStats
  }
}

/**
 * useConnectionRecommendations - Get recommended connections
 */
export function useConnectionRecommendations(
  options?: { userId?: string; limit?: number }
): HookResult<ConnectionRecommendation[]> & {
  refreshRecommendations: () => Promise<void>
  skipRecommendation: (userId: string) => Promise<void>
} {
  const { data: session } = useSession()
  const [recommendations, setRecommendations] = useState<ConnectionRecommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const userId = options?.userId || session?.user?.id
  const limit = options?.limit || 10

  const fetchRecommendations = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(
        `/api/network/recommendations?userId=${userId}&limit=${limit}`
      )
      if (!response.ok) throw new Error('Failed to fetch recommendations')
      const data = await response.json()
      setRecommendations(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [userId, limit])

  const refreshRecommendations = useCallback(async () => {
    await fetchRecommendations()
  }, [fetchRecommendations])

  const skipRecommendation = useCallback(async (skippedUserId: string): Promise<void> => {
    try {
      const response = await fetch('/api/network/recommendations/skip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skippedUserId })
      })
      if (!response.ok) throw new Error('Failed to skip recommendation')
      await fetchRecommendations()
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      throw error
    }
  }, [fetchRecommendations])

  useEffect(() => {
    fetchRecommendations()
  }, [fetchRecommendations])

  return {
    data: recommendations,
    loading,
    error,
    refreshRecommendations,
    skipRecommendation
  }
}
