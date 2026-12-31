'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  TrendingMetric,
  HashtagMetrics,
  Influencer,
  InfluencerTrendingActivity,
  TrendingPrediction,
  TrendingAlert,
  TrendingReport,
  TrendingTimeframe,
  matchInfluencersToTrend,
  calculateTrendStrength
} from '@/lib/trending-utils'

/**
 * Hook for real-time trending metrics
 */
export function useTrendingMetrics(timeframe: TrendingTimeframe = '24H') {
  const [trends, setTrends] = useState<TrendingMetric[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshInterval, setRefreshInterval] = useState<number | null>(null)

  const fetchTrends = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/trending/metrics?timeframe=${timeframe}`)
      if (!response.ok) throw new Error('Failed to fetch trending metrics')

      const data = await response.json()
      setTrends(data.trends || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [timeframe])

  const startAutoRefresh = useCallback((intervalSeconds: number = 60) => {
    const interval = setInterval(() => {
      fetchTrends()
    }, intervalSeconds * 1000)
    setRefreshInterval(interval as any)
    return interval
  }, [fetchTrends])

  const stopAutoRefresh = useCallback(() => {
    if (refreshInterval) {
      clearInterval(refreshInterval)
      setRefreshInterval(null)
    }
  }, [refreshInterval])

  useEffect(() => {
    fetchTrends()
    return () => stopAutoRefresh()
  }, [fetchTrends, stopAutoRefresh])

  return {
    trends,
    loading,
    error,
    fetchTrends,
    startAutoRefresh,
    stopAutoRefresh
  }
}

/**
 * Hook for hashtag trending and metrics
 */
export function useHashtagTrending() {
  const [hashtags, setHashtags] = useState<HashtagMetrics[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedHashtag, setSelectedHashtag] = useState<HashtagMetrics | null>(null)

  const fetchHashtagMetrics = useCallback(async (limit: number = 20) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/trending/hashtags?limit=${limit}`)
      if (!response.ok) throw new Error('Failed to fetch hashtag metrics')

      const data = await response.json()
      setHashtags(data.hashtags || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const getHashtagDetails = useCallback(async (hashtag: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/trending/hashtags/${encodeURIComponent(hashtag)}`)
      if (!response.ok) throw new Error('Failed to fetch hashtag details')

      const data = await response.json()
      setSelectedHashtag(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      return null
    }
  }, [])

  const trackHashtag = useCallback(async (hashtag: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/trending/hashtags/${encodeURIComponent(hashtag)}/track`, {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to track hashtag')

      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  useEffect(() => {
    fetchHashtagMetrics()
  }, [fetchHashtagMetrics])

  return {
    hashtags,
    selectedHashtag,
    loading,
    error,
    fetchHashtagMetrics,
    getHashtagDetails,
    trackHashtag
  }
}

/**
 * Hook for influencer trending and discovery
 */
export function useInfluencerTrending() {
  const [influencers, setInfluencers] = useState<InfluencerTrendingActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedInfluencer, setSelectedInfluencer] = useState<InfluencerTrendingActivity | null>(null)

  const fetchTrendingInfluencers = useCallback(async (limit: number = 20, tier?: string) => {
    try {
      setLoading(true)
      setError(null)

      const query = tier ? `?limit=${limit}&tier=${tier}` : `?limit=${limit}`
      const response = await fetch(`/api/trending/influencers${query}`)
      if (!response.ok) throw new Error('Failed to fetch influencers')

      const data = await response.json()
      setInfluencers(data.influencers || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const findInfluencersForTrend = useCallback(
    async (trendTopics: string[], trendHashtags: string[]) => {
      try {
        setError(null)

        const response = await fetch('/api/trending/influencers/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topics: trendTopics, hashtags: trendHashtags })
        })

        if (!response.ok) throw new Error('Failed to find influencers')

        const data = await response.json()
        return data.matches || []
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
        return []
      }
    },
    []
  )

  const getInfluencerProfile = useCallback(async (influencerId: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/trending/influencers/${influencerId}`)
      if (!response.ok) throw new Error('Failed to fetch influencer profile')

      const data = await response.json()
      setSelectedInfluencer(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      return null
    }
  }, [])

  const followInfluencer = useCallback(async (influencerId: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/trending/influencers/${influencerId}/follow`, {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to follow influencer')

      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  useEffect(() => {
    fetchTrendingInfluencers()
  }, [fetchTrendingInfluencers])

  return {
    influencers,
    selectedInfluencer,
    loading,
    error,
    fetchTrendingInfluencers,
    findInfluencersForTrend,
    getInfluencerProfile,
    followInfluencer
  }
}

/**
 * Hook for trending predictions
 */
export function useTrendingPredictions() {
  const [predictions, setPredictions] = useState<TrendingPrediction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPredictions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/trending/predictions')
      if (!response.ok) throw new Error('Failed to fetch predictions')

      const data = await response.json()
      setPredictions(data.predictions || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const getPredictionForItem = useCallback(
    async (itemId: string, itemType: string) => {
      try {
        setError(null)

        const response = await fetch(
          `/api/trending/predictions/${itemType}/${encodeURIComponent(itemId)}`
        )
        if (!response.ok) throw new Error('Failed to fetch prediction')

        return await response.json()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
        return null
      }
    },
    []
  )

  useEffect(() => {
    fetchPredictions()
  }, [fetchPredictions])

  return {
    predictions,
    loading,
    error,
    fetchPredictions,
    getPredictionForItem
  }
}

/**
 * Hook for trending alerts
 */
export function useTrendingAlerts() {
  const [alerts, setAlerts] = useState<TrendingAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/trending/alerts')
      if (!response.ok) throw new Error('Failed to fetch alerts')

      const data = await response.json()
      setAlerts(data.alerts || [])
      setUnreadCount(data.unreadCount || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const acknowledgeAlert = useCallback(async (alertId: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/trending/alerts/${alertId}/acknowledge`, {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to acknowledge alert')

      setAlerts((prev) => prev.filter((a) => a.id !== alertId))
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  const setAlertPreferences = useCallback(async (preferences: any) => {
    try {
      setError(null)

      const response = await fetch('/api/trending/alerts/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences)
      })

      if (!response.ok) throw new Error('Failed to update preferences')

      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  useEffect(() => {
    fetchAlerts()
    const interval = setInterval(fetchAlerts, 60000) // Refresh every minute
    return () => clearInterval(interval)
  }, [fetchAlerts])

  return {
    alerts,
    unreadCount,
    loading,
    error,
    fetchAlerts,
    acknowledgeAlert,
    setAlertPreferences
  }
}

/**
 * Hook for trending analytics and reports
 */
export function useTrendingAnalytics() {
  const [report, setReport] = useState<TrendingReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState<TrendingTimeframe>('24H')

  const fetchReport = useCallback(
    async (tf: TrendingTimeframe = '24H') => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/trending/analytics/report?timeframe=${tf}`)
        if (!response.ok) throw new Error('Failed to fetch report')

        const data = await response.json()
        setReport(data)
        setTimeframe(tf)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const getTimeSeries = useCallback(
    async (itemId: string, itemType: string, hours: number = 24) => {
      try {
        setError(null)

        const response = await fetch(
          `/api/trending/analytics/timeseries/${itemType}/${encodeURIComponent(itemId)}?hours=${hours}`
        )
        if (!response.ok) throw new Error('Failed to fetch time series')

        return await response.json()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
        return null
      }
    },
    []
  )

  useEffect(() => {
    fetchReport()
  }, [fetchReport])

  return {
    report,
    timeframe,
    loading,
    error,
    fetchReport,
    getTimeSeries
  }
}

/**
 * Hook for hashtag comparison
 */
export function useHashtagComparison() {
  const [comparison, setComparison] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const compareHashtags = useCallback(async (hashtags: string[]) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/trending/hashtags/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hashtags })
      })

      if (!response.ok) throw new Error('Failed to compare hashtags')

      const data = await response.json()
      setComparison(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    comparison,
    loading,
    error,
    compareHashtags
  }
}

/**
 * Hook for competitive analysis
 */
export function useCompetitiveAnalysis() {
  const [analysis, setAnalysis] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const analyzeCompetition = useCallback(async (itemId: string, itemType: string) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(
        `/api/trending/analytics/competitive/${itemType}/${encodeURIComponent(itemId)}`
      )
      if (!response.ok) throw new Error('Failed to fetch analysis')

      const data = await response.json()
      setAnalysis(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    analysis,
    loading,
    error,
    analyzeCompetition
  }
}

/**
 * Hook for anomaly detection
 */
export function useAnomalyDetection() {
  const [anomalies, setAnomalies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnomalies = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/trending/anomalies')
      if (!response.ok) throw new Error('Failed to fetch anomalies')

      const data = await response.json()
      setAnomalies(data.anomalies || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const investigateAnomaly = useCallback(async (anomalyId: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/trending/anomalies/${anomalyId}`)
      if (!response.ok) throw new Error('Failed to fetch anomaly details')

      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      return null
    }
  }, [])

  useEffect(() => {
    fetchAnomalies()
  }, [fetchAnomalies])

  return {
    anomalies,
    loading,
    error,
    fetchAnomalies,
    investigateAnomaly
  }
}
