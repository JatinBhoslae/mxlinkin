/**
 * Admin & Moderation Hooks
 * Custom hooks for managing moderation, reports, and admin actions
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type {
  ModerationReport,
  ModerationAction as ModerationActionType,
  Appeal,
  AdminUser,
  ModerationStats,
  AdminActivityLog
} from '@/lib/admin-moderation-utils'
import {
  sortReports,
  filterReports,
  calculateModerationStats
} from '@/lib/admin-moderation-utils'

export interface UseModeratorReportsOptions {
  limit?: number
  status?: string
  dateFrom?: string
  dateTo?: string
}

export interface UseModeratorReportsReturn {
  reports: ModerationReport[]
  stats: ModerationStats
  loading: boolean
  error: string | null
  resolveReport: (reportId: string, action: string, notes: string) => Promise<void>
  deleteReport: (reportId: string) => Promise<void>
  refreshReports: () => Promise<void>
}

/**
 * useModeratorReports Hook
 * Manages moderation reports
 */
export function useModeratorReports(
  options: UseModeratorReportsOptions = {}
): UseModeratorReportsReturn {
  const { data: session } = useSession()
  const { limit = 50, status, dateFrom, dateTo } = options

  const [reports, setReports] = useState<ModerationReport[]>([])
  const [stats, setStats] = useState<ModerationStats>({
    totalReports: 0,
    pendingReports: 0,
    resolvedReports: 0,
    actionsThisMonth: 0,
    appealsThisMonth: 0,
    averageResolutionTime: 0,
    reportsByReason: {} as Record<any, number>,
    actionsByType: {} as Record<any, number>
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchReports = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const query = new URLSearchParams({
        limit: limit.toString(),
        ...(status && { status }),
        ...(dateFrom && { dateFrom }),
        ...(dateTo && { dateTo })
      })
      const res = await fetch(`/api/admin/reports?${query}`)
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'Failed to fetch reports')

      const sortedReports = sortReports(data.reports || [])
      setReports(sortedReports)
      setStats(calculateModerationStats(sortedReports))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, limit, status, dateFrom, dateTo])

  const resolveReport = useCallback(
    async (reportId: string, action: string, notes: string) => {
      try {
        const res = await fetch(`/api/admin/reports/${reportId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, notes })
        })
        if (!res.ok) throw new Error('Failed to resolve report')
        await fetchReports()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchReports])

  const deleteReport = useCallback(
    async (reportId: string) => {
      try {
        const res = await fetch(`/api/admin/reports/${reportId}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete report')
        await fetchReports()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchReports])

  const refreshReports = useCallback(() => fetchReports(), [fetchReports])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  return {
    reports,
    stats,
    loading,
    error,
    resolveReport,
    deleteReport,
    refreshReports
  }
}

/**
 * useAppeals Hook
 * Manages user appeals for moderation actions
 */
export function useAppeals() {
  const { data: session } = useSession()
  const [appeals, setAppeals] = useState<Appeal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAppeals = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch('/api/admin/appeals')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch appeals')
      setAppeals(data.appeals || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  const reviewAppeal = useCallback(
    async (appealId: string, approved: boolean, notes: string) => {
      try {
        const res = await fetch(`/api/admin/appeals/${appealId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approved, notes })
        })
        if (!res.ok) throw new Error('Failed to review appeal')
        await fetchAppeals()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchAppeals])

  useEffect(() => {
    fetchAppeals()
  }, [fetchAppeals])

  return { appeals, loading, error, reviewAppeal, refreshAppeals: fetchAppeals }
}

/**
 * useAdminUsers Hook
 * Manages admin users and permissions
 */
export function useAdminUsers() {
  const { data: session } = useSession()
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAdmins = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch('/api/admin/users')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch admin users')
      setAdmins(data.admins || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  const updateAdminRole = useCallback(
    async (userId: string, role: string) => {
      try {
        const res = await fetch(`/api/admin/users/${userId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role })
        })
        if (!res.ok) throw new Error('Failed to update admin user')
        await fetchAdmins()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchAdmins])

  useEffect(() => {
    fetchAdmins()
  }, [fetchAdmins])

  return { admins, loading, error, updateAdminRole, refreshAdmins: fetchAdmins }
}

/**
 * useAdminActivityLog Hook
 * Monitors admin actions
 */
export function useAdminActivityLog(limit: number = 100) {
  const { data: session } = useSession()
  const [logs, setLogs] = useState<AdminActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchLogs = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch(`/api/admin/activity-logs?limit=${limit}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch activity logs')
      setLogs(data.logs || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, limit])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  return { logs, loading, error, refreshLogs: fetchLogs }
}
