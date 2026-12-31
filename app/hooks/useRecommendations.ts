'use client'

import { useState, useCallback, useEffect } from 'react'
import type {
  Recommendation,
  RecommendationRequest,
  RecommendationInsight,
  RecommendationDraft,
  RecommendationType
} from '@/lib/recommendations-utils'

/**
 * Hook for managing recommendations
 */
export function useRecommendations(userId?: string) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchRecommendations = useCallback(async () => {
    try {
      setLoading(true)
      const url = userId
        ? `/api/recommendations?userId=${userId}`
        : '/api/recommendations'
      const response = await fetch(url)
      if (!response.ok) throw new Error('Failed to fetch recommendations')
      const data = await response.json()
      setRecommendations(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchRecommendations()
  }, [fetchRecommendations])

  const updateRecommendation = useCallback(async (
    recommendationId: string,
    updates: Partial<Recommendation>
  ) => {
    try {
      const response = await fetch(`/api/recommendations/${recommendationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!response.ok) throw new Error('Failed to update recommendation')
      const data = await response.json()
      setRecommendations((prev) =>
        prev.map((r) => (r.id === recommendationId ? data : r))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const deleteRecommendation = useCallback(async (recommendationId: string) => {
    try {
      const response = await fetch(`/api/recommendations/${recommendationId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete recommendation')
      setRecommendations((prev) => prev.filter((r) => r.id !== recommendationId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const togglePin = useCallback(async (recommendationId: string) => {
    try {
      const response = await fetch(`/api/recommendations/${recommendationId}/pin`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to toggle pin')
      const data = await response.json()
      setRecommendations((prev) =>
        prev.map((r) => (r.id === recommendationId ? data : r))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const toggleVisibility = useCallback(async (recommendationId: string) => {
    try {
      const response = await fetch(`/api/recommendations/${recommendationId}/visibility`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to toggle visibility')
      const data = await response.json()
      setRecommendations((prev) =>
        prev.map((r) => (r.id === recommendationId ? data : r))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const markHelpful = useCallback(async (recommendationId: string) => {
    try {
      const response = await fetch(`/api/recommendations/${recommendationId}/helpful`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to mark as helpful')
      const data = await response.json()
      setRecommendations((prev) =>
        prev.map((r) => (r.id === recommendationId ? data : r))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    recommendations,
    loading,
    error,
    updateRecommendation,
    deleteRecommendation,
    togglePin,
    toggleVisibility,
    markHelpful,
    refetch: fetchRecommendations
  }
}

/**
 * Hook for managing recommendation requests
 */
export function useRecommendationRequests() {
  const [requests, setRequests] = useState<RecommendationRequest[]>([])
  const [sentRequests, setSentRequests] = useState<RecommendationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true)
      const [receivedRes, sentRes] = await Promise.all([
        fetch('/api/recommendations/requests/received'),
        fetch('/api/recommendations/requests/sent'),
      ])

      if (!receivedRes.ok || !sentRes.ok) {
        throw new Error('Failed to fetch requests')
      }

      const [received, sent] = await Promise.all([
        receivedRes.json(),
        sentRes.json(),
      ])

      setRequests(received)
      setSentRequests(sent)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRequests()
  }, [fetchRequests])

  const sendRequest = useCallback(async (requestData: {
    recipientId: string
    relationship: RecommendationType
    position?: string
    company?: string
    message?: string
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/recommendations/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      })
      if (!response.ok) throw new Error('Failed to send request')
      const data = await response.json()
      setSentRequests((prev) => [...prev, data])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const respondToRequest = useCallback(async (
    requestId: string,
    action: 'accept' | 'decline',
    declineReason?: string
  ) => {
    try {
      const response = await fetch(`/api/recommendations/requests/${requestId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, declineReason })
      })
      if (!response.ok) throw new Error('Failed to respond to request')
      const data = await response.json()
      setRequests((prev) => prev.filter((r) => r.id !== requestId))
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const cancelRequest = useCallback(async (requestId: string) => {
    try {
      const response = await fetch(`/api/recommendations/requests/${requestId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to cancel request')
      setSentRequests((prev) => prev.filter((r) => r.id !== requestId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    requests,
    sentRequests,
    loading,
    error,
    sendRequest,
    respondToRequest,
    cancelRequest,
    refetch: fetchRequests
  }
}

/**
 * Hook for writing recommendations
 */
export function useWriteRecommendation(requestId?: string) {
  const [draft, setDraft] = useState<RecommendationDraft | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchDraft = useCallback(async () => {
    if (!requestId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/recommendations/drafts/${requestId}`)
      if (response.ok) {
        const data = await response.json()
        setDraft(data)
      }
    } catch (err) {
      console.error('Failed to fetch draft:', err)
    } finally {
      setLoading(false)
    }
  }, [requestId])

  useEffect(() => {
    fetchDraft()
  }, [fetchDraft])

  const saveDraft = useCallback(async (draftData: Partial<RecommendationDraft>) => {
    if (!requestId) return

    try {
      setSaving(true)
      const response = await fetch('/api/recommendations/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draftData, requestId })
      })
      if (!response.ok) throw new Error('Failed to save draft')
      const data = await response.json()
      setDraft(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setSaving(false)
    }
  }, [requestId])

  const submitRecommendation = useCallback(async (recommendationData: {
    requestId: string
    recipientId: string
    relationship: RecommendationType
    content: string
    highlights: string[]
    skills: string[]
    position?: string
    company?: string
    yearsWorkedTogether?: number
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recommendationData)
      })
      if (!response.ok) throw new Error('Failed to submit recommendation')
      const data = await response.json()
      
      // Clear draft after successful submission
      if (requestId) {
        await fetch(`/api/recommendations/drafts/${requestId}`, {
          method: 'DELETE'
        })
        setDraft(null)
      }
      
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [requestId])

  const deleteDraft = useCallback(async () => {
    if (!requestId) return

    try {
      await fetch(`/api/recommendations/drafts/${requestId}`, {
        method: 'DELETE'
      })
      setDraft(null)
    } catch (err) {
      console.error('Failed to delete draft:', err)
    }
  }, [requestId])

  return {
    draft,
    loading,
    saving,
    error,
    saveDraft,
    submitRecommendation,
    deleteDraft
  }
}

/**
 * Hook for recommendation insights
 */
export function useRecommendationInsights() {
  const [insights, setInsights] = useState<RecommendationInsight | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/recommendations/insights')
        if (!response.ok) throw new Error('Failed to fetch insights')
        const data = await response.json()
        setInsights(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchInsights()
  }, [])

  return {
    insights,
    loading,
    error
  }
}

/**
 * Hook for recommendation given (written by user)
 */
export function useGivenRecommendations() {
  const [givenRecommendations, setGivenRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchGivenRecommendations = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/recommendations/given')
        if (!response.ok) throw new Error('Failed to fetch given recommendations')
        const data = await response.json()
        setGivenRecommendations(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchGivenRecommendations()
  }, [])

  return {
    givenRecommendations,
    loading,
    error
  }
}
