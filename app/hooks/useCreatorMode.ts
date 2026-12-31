'use client'

import { useState, useCallback, useEffect } from 'react'
import type {
  CreatorProfile,
  Newsletter,
  NewsletterEdition,
  NewsletterSubscription,
  ContentAnalytics,
  CreatorGoal,
  CreatorInsight,
  NewsletterFrequency,
  NewsletterStatus
} from '@/lib/creator-mode-utils'

/**
 * Hook for managing creator profile
 */
export function useCreatorProfile(userId?: string) {
  const [profile, setProfile] = useState<CreatorProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return

    const fetchProfile = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/creator/profile/${userId}`)
        if (!response.ok) throw new Error('Failed to fetch creator profile')
        const data = await response.json()
        setProfile(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [userId])

  const enableCreatorMode = useCallback(async (creatorData: {
    displayName: string
    tagline?: string
    topics: string[]
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/creator/enable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creatorData)
      })
      if (!response.ok) throw new Error('Failed to enable creator mode')
      const data = await response.json()
      setProfile(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const updateProfile = useCallback(async (updates: Partial<CreatorProfile>) => {
    try {
      setLoading(true)
      const response = await fetch('/api/creator/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!response.ok) throw new Error('Failed to update profile')
      const data = await response.json()
      setProfile(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    profile,
    loading,
    error,
    enableCreatorMode,
    updateProfile
  }
}

/**
 * Hook for managing newsletters
 */
export function useNewsletters(creatorId?: string) {
  const [newsletters, setNewsletters] = useState<Newsletter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchNewsletters = useCallback(async () => {
    try {
      setLoading(true)
      const url = creatorId
        ? `/api/newsletters?creatorId=${creatorId}`
        : '/api/newsletters'
      const response = await fetch(url)
      if (!response.ok) throw new Error('Failed to fetch newsletters')
      const data = await response.json()
      setNewsletters(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [creatorId])

  useEffect(() => {
    fetchNewsletters()
  }, [fetchNewsletters])

  const createNewsletter = useCallback(async (newsletterData: {
    title: string
    description: string
    frequency: NewsletterFrequency
    topics: string[]
    coverImage?: string
    isPaid?: boolean
    price?: number
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/newsletters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newsletterData)
      })
      if (!response.ok) throw new Error('Failed to create newsletter')
      const data = await response.json()
      setNewsletters((prev) => [...prev, data])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const updateNewsletter = useCallback(async (
    newsletterId: string,
    updates: Partial<Newsletter>
  ) => {
    try {
      const response = await fetch(`/api/newsletters/${newsletterId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!response.ok) throw new Error('Failed to update newsletter')
      const data = await response.json()
      setNewsletters((prev) =>
        prev.map((n) => (n.id === newsletterId ? data : n))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const deleteNewsletter = useCallback(async (newsletterId: string) => {
    try {
      const response = await fetch(`/api/newsletters/${newsletterId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete newsletter')
      setNewsletters((prev) => prev.filter((n) => n.id !== newsletterId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    newsletters,
    loading,
    error,
    createNewsletter,
    updateNewsletter,
    deleteNewsletter,
    refetch: fetchNewsletters
  }
}

/**
 * Hook for managing newsletter editions
 */
export function useNewsletterEditions(newsletterId?: string) {
  const [editions, setEditions] = useState<NewsletterEdition[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEditions = useCallback(async () => {
    if (!newsletterId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/newsletters/${newsletterId}/editions`)
      if (!response.ok) throw new Error('Failed to fetch editions')
      const data = await response.json()
      setEditions(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [newsletterId])

  useEffect(() => {
    fetchEditions()
  }, [fetchEditions])

  const createEdition = useCallback(async (editionData: {
    title: string
    content: string
    excerpt: string
    coverImage?: string
    scheduledFor?: string
  }) => {
    if (!newsletterId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/newsletters/${newsletterId}/editions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editionData)
      })
      if (!response.ok) throw new Error('Failed to create edition')
      const data = await response.json()
      setEditions((prev) => [data, ...prev])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [newsletterId])

  const publishEdition = useCallback(async (editionId: string) => {
    try {
      const response = await fetch(`/api/newsletters/editions/${editionId}/publish`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to publish edition')
      const data = await response.json()
      setEditions((prev) =>
        prev.map((e) => (e.id === editionId ? data : e))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const updateEdition = useCallback(async (
    editionId: string,
    updates: Partial<NewsletterEdition>
  ) => {
    try {
      const response = await fetch(`/api/newsletters/editions/${editionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!response.ok) throw new Error('Failed to update edition')
      const data = await response.json()
      setEditions((prev) =>
        prev.map((e) => (e.id === editionId ? data : e))
      )
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const deleteEdition = useCallback(async (editionId: string) => {
    try {
      const response = await fetch(`/api/newsletters/editions/${editionId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete edition')
      setEditions((prev) => prev.filter((e) => e.id !== editionId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    editions,
    loading,
    error,
    createEdition,
    publishEdition,
    updateEdition,
    deleteEdition,
    refetch: fetchEditions
  }
}

/**
 * Hook for managing newsletter subscriptions
 */
export function useNewsletterSubscriptions(newsletterId?: string) {
  const [subscriptions, setSubscriptions] = useState<NewsletterSubscription[]>([])
  const [subscriberCount, setSubscriberCount] = useState(0)
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const checkSubscription = useCallback(async () => {
    if (!newsletterId) return

    try {
      const response = await fetch(`/api/newsletters/${newsletterId}/subscription`)
      if (response.ok) {
        const data = await response.json()
        setIsSubscribed(data.isSubscribed)
      }
    } catch (err) {
      console.error('Failed to check subscription:', err)
    }
  }, [newsletterId])

  const fetchSubscriberCount = useCallback(async () => {
    if (!newsletterId) return

    try {
      const response = await fetch(`/api/newsletters/${newsletterId}/subscribers/count`)
      if (response.ok) {
        const data = await response.json()
        setSubscriberCount(data.count)
      }
    } catch (err) {
      console.error('Failed to fetch subscriber count:', err)
    }
  }, [newsletterId])

  useEffect(() => {
    checkSubscription()
    fetchSubscriberCount()
  }, [checkSubscription, fetchSubscriberCount])

  const subscribe = useCallback(async (emailNotifications: boolean = true) => {
    if (!newsletterId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/newsletters/${newsletterId}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailNotifications })
      })
      if (!response.ok) throw new Error('Failed to subscribe')
      setIsSubscribed(true)
      setSubscriberCount((prev) => prev + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [newsletterId])

  const unsubscribe = useCallback(async () => {
    if (!newsletterId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/newsletters/${newsletterId}/unsubscribe`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to unsubscribe')
      setIsSubscribed(false)
      setSubscriberCount((prev) => Math.max(0, prev - 1))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [newsletterId])

  return {
    subscriptions,
    subscriberCount,
    isSubscribed,
    loading,
    error,
    subscribe,
    unsubscribe,
    refetch: checkSubscription
  }
}

/**
 * Hook for creator analytics
 */
export function useCreatorAnalytics(creatorId?: string) {
  const [analytics, setAnalytics] = useState<ContentAnalytics[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = useCallback(async (dateRange?: {
    start: string
    end: string
  }) => {
    if (!creatorId) return

    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (dateRange) {
        params.append('start', dateRange.start)
        params.append('end', dateRange.end)
      }
      const url = `/api/creator/${creatorId}/analytics?${params}`
      const response = await fetch(url)
      if (!response.ok) throw new Error('Failed to fetch analytics')
      const data = await response.json()
      setAnalytics(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [creatorId])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  return {
    analytics,
    loading,
    error,
    refetch: fetchAnalytics
  }
}

/**
 * Hook for creator goals
 */
export function useCreatorGoals(creatorId?: string) {
  const [goals, setGoals] = useState<CreatorGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchGoals = useCallback(async () => {
    if (!creatorId) return

    try {
      setLoading(true)
      const response = await fetch(`/api/creator/${creatorId}/goals`)
      if (!response.ok) throw new Error('Failed to fetch goals')
      const data = await response.json()
      setGoals(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [creatorId])

  useEffect(() => {
    fetchGoals()
  }, [fetchGoals])

  const createGoal = useCallback(async (goalData: {
    type: CreatorGoal['type']
    target: number
    deadline?: string
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/creator/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(goalData)
      })
      if (!response.ok) throw new Error('Failed to create goal')
      const data = await response.json()
      setGoals((prev) => [...prev, data])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const deleteGoal = useCallback(async (goalId: string) => {
    try {
      const response = await fetch(`/api/creator/goals/${goalId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete goal')
      setGoals((prev) => prev.filter((g) => g.id !== goalId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    goals,
    loading,
    error,
    createGoal,
    deleteGoal,
    refetch: fetchGoals
  }
}

/**
 * Hook for creator insights
 */
export function useCreatorInsights(creatorId?: string) {
  const [insights, setInsights] = useState<CreatorInsight[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!creatorId) return

    const fetchInsights = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/creator/${creatorId}/insights`)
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
  }, [creatorId])

  const dismissInsight = useCallback(async (insightId: string) => {
    try {
      await fetch(`/api/creator/insights/${insightId}/dismiss`, {
        method: 'POST'
      })
      setInsights((prev) => prev.filter((i) => i.id !== insightId))
    } catch (err) {
      console.error('Failed to dismiss insight:', err)
    }
  }, [])

  return {
    insights,
    loading,
    error,
    dismissInsight
  }
}
