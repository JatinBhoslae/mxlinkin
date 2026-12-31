/**
 * Integrations Hooks
 * Custom hooks for managing third-party integrations
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type { Integration, IntegrationStats, SyncLog } from '@/lib/integrations-utils'
import { sortIntegrations, calculateIntegrationStats } from '@/lib/integrations-utils'

export interface UseIntegrationsOptions {
  limit?: number
}

export interface UseIntegrationsReturn {
  integrations: Integration[]
  stats: IntegrationStats
  loading: boolean
  error: string | null
  connectIntegration: (type: string, config: any) => Promise<void>
  disconnectIntegration: (integrationId: string) => Promise<void>
  syncIntegration: (integrationId: string) => Promise<void>
  refreshIntegrations: () => Promise<void>
}

/**
 * useIntegrations Hook
 * Manages user integrations
 */
export function useIntegrations(options: UseIntegrationsOptions = {}): UseIntegrationsReturn {
  const { data: session } = useSession()
  const { limit = 50 } = options

  const [integrations, setIntegrations] = useState<Integration[]>([])
  const [stats, setStats] = useState<IntegrationStats>({
    totalIntegrations: 0,
    activeIntegrations: 0,
    errorIntegrations: 0,
    lastSyncTime: 'Never',
    totalRecordsSynced: 0,
    successRate: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchIntegrations = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch(`/api/integrations?limit=${limit}`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to fetch integrations')

      const sorted = sortIntegrations(data.integrations || [])
      setIntegrations(sorted)
      setStats(calculateIntegrationStats(sorted))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, limit])

  const connectIntegration = useCallback(
    async (type: string, config: any) => {
      try {
        const res = await fetch('/api/integrations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, config })
        })
        if (!res.ok) throw new Error('Failed to connect integration')
        await fetchIntegrations()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchIntegrations])

  const disconnectIntegration = useCallback(
    async (integrationId: string) => {
      try {
        const res = await fetch(`/api/integrations/${integrationId}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to disconnect integration')
        await fetchIntegrations()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchIntegrations])

  const syncIntegration = useCallback(
    async (integrationId: string) => {
      try {
        const res = await fetch(`/api/integrations/${integrationId}/sync`, { method: 'POST' })
        if (!res.ok) throw new Error('Failed to sync integration')
        await fetchIntegrations()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchIntegrations])

  const refreshIntegrations = useCallback(() => fetchIntegrations(), [fetchIntegrations])

  useEffect(() => {
    fetchIntegrations()
  }, [fetchIntegrations])

  return {
    integrations,
    stats,
    loading,
    error,
    connectIntegration,
    disconnectIntegration,
    syncIntegration,
    refreshIntegrations
  }
}

/**
 * useSyncLogs Hook
 * Retrieves sync logs for integrations
 */
export function useSyncLogs(integrationId?: string) {
  const { data: session } = useSession()
  const [logs, setLogs] = useState<SyncLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchLogs = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const query = integrationId ? `?integrationId=${integrationId}` : ''
      const res = await fetch(`/api/integrations/sync-logs${query}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch sync logs')
      setLogs(data.logs || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, integrationId])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  return { logs, loading, error, refreshLogs: fetchLogs }
}
