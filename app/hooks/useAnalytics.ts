/**
 * Analytics Hooks
 * Custom hooks for accessing analytics data and insights
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type { ProfileAnalytics, PostAnalytics, JobAnalytics } from '@/lib/analytics-utils'

export type AnalyticsPeriod = '7d' | '30d' | '90d' | '1y'

export interface UseProfileAnalyticsOptions {
  period?: AnalyticsPeriod
}

export interface UseProfileAnalyticsReturn {
  analytics: ProfileAnalytics | null
  loading: boolean
  error: string | null
  refreshAnalytics: () => Promise<void>
  setPeriod: (period: AnalyticsPeriod) => void
}

/**
 * useProfileAnalytics Hook
 * Fetches and manages profile analytics data
 */
export function useProfileAnalytics(
  options: UseProfileAnalyticsOptions = {}
): UseProfileAnalyticsReturn {
  const { data: session } = useSession()
  const [period, setPeriod] = useState<AnalyticsPeriod>(options.period || '30d')
  const [analytics, setAnalytics] = useState<ProfileAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/analytics/profile?period=${period}`)

      if (!response.ok) throw new Error('Failed to fetch analytics')

      const data = await response.json()
      setAnalytics(data.analytics)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, period])

  useEffect(() => {
    fetchAnalytics()
  }, [session?.user?.id, period])

  const refreshAnalytics = useCallback(async () => {
    await fetchAnalytics()
  }, [fetchAnalytics])

  return {
    analytics,
    loading,
    error,
    refreshAnalytics,
    setPeriod
  }
}

export interface UsePostAnalyticsOptions {
  postId: string
}

export interface UsePostAnalyticsReturn {
  analytics: PostAnalytics | null
  loading: boolean
  error: string | null
  refreshAnalytics: () => Promise<void>
}

/**
 * usePostAnalytics Hook
 * Fetches analytics for a specific post
 */
export function usePostAnalytics(options: UsePostAnalyticsOptions): UsePostAnalyticsReturn {
  const { data: session } = useSession()
  const { postId } = options
  const [analytics, setAnalytics] = useState<PostAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    if (!session?.user?.id || !postId) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/posts/${postId}/analytics`)

      if (!response.ok) throw new Error('Failed to fetch post analytics')

      const data = await response.json()
      setAnalytics(data.analytics)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch post analytics')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, postId])

  useEffect(() => {
    fetchAnalytics()
  }, [session?.user?.id, postId])

  const refreshAnalytics = useCallback(async () => {
    await fetchAnalytics()
  }, [fetchAnalytics])

  return {
    analytics,
    loading,
    error,
    refreshAnalytics
  }
}

export interface UseJobAnalyticsOptions {
  jobId: string
  period?: AnalyticsPeriod
}

export interface UseJobAnalyticsReturn {
  analytics: JobAnalytics | null
  loading: boolean
  error: string | null
  refreshAnalytics: () => Promise<void>
  setPeriod: (period: AnalyticsPeriod) => void
}

/**
 * useJobAnalytics Hook
 * Fetches analytics for job postings
 */
export function useJobAnalytics(options: UseJobAnalyticsOptions): UseJobAnalyticsReturn {
  const { data: session } = useSession()
  const { jobId } = options
  const [period, setPeriod] = useState<AnalyticsPeriod>(options.period || '30d')
  const [analytics, setAnalytics] = useState<JobAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async () => {
    if (!session?.user?.id || !jobId) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/jobs/${jobId}/analytics?period=${period}`)

      if (!response.ok) throw new Error('Failed to fetch job analytics')

      const data = await response.json()
      setAnalytics(data.analytics)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch job analytics')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, jobId, period])

  useEffect(() => {
    fetchAnalytics()
  }, [session?.user?.id, jobId, period])

  const refreshAnalytics = useCallback(async () => {
    await fetchAnalytics()
  }, [fetchAnalytics])

  return {
    analytics,
    loading,
    error,
    refreshAnalytics,
    setPeriod
  }
}

export interface UseEngagementMetricsReturn {
  metrics: {
    totalPosts: number
    totalEngagement: number
    averageEngagementRate: number
    topPost: string | null
  } | null
  loading: boolean
  error: string | null
  refreshMetrics: () => Promise<void>
}

/**
 * useEngagementMetrics Hook
 * Fetches overall engagement metrics
 */
export function useEngagementMetrics(): UseEngagementMetricsReturn {
  const { data: session } = useSession()
  const [metrics, setMetrics] = useState<UseEngagementMetricsReturn['metrics']>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMetrics = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/analytics/engagement')

      if (!response.ok) throw new Error('Failed to fetch engagement metrics')

      const data = await response.json()
      setMetrics(data.metrics)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch engagement metrics')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  useEffect(() => {
    fetchMetrics()
  }, [session?.user?.id])

  const refreshMetrics = useCallback(async () => {
    await fetchMetrics()
  }, [fetchMetrics])

  return {
    metrics,
    loading,
    error,
    refreshMetrics
  }
}
