'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  Post,
  TrendingItem,
  DiscoveryCard,
  UserInterests,
  SortOption,
  SearchSuggestion,
  rankPostsForFeed,
  getTrendingTopics,
  extractUserInterestsFromActivity,
  generateSearchSuggestions,
  getPostRecommendations,
  filterPostsByType
} from '@/lib/feed-utils'

/**
 * Hook for personalized feed with smart ranking
 */
export function usePersonalizedFeed() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sortBy, setSortBy] = useState<SortOption>('RELEVANT')
  const [filter, setFilter] = useState<'ALL' | 'MEDIA' | 'TEXT' | 'ARTICLES'>('ALL')

  const fetchFeed = useCallback(async (sort: SortOption = 'RELEVANT') => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/feed/personalized?sort=${sort}`)
      if (!response.ok) throw new Error('Failed to fetch feed')

      const data = await response.json()
      setPosts(data.posts || [])
      setSortBy(sort)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshFeed = useCallback(async () => {
    await fetchFeed(sortBy)
  }, [fetchFeed, sortBy])

  const applyFilter = useCallback((contentFilter: 'ALL' | 'MEDIA' | 'TEXT' | 'ARTICLES') => {
    setFilter(contentFilter)
  }, [])

  const changeSortOrder = useCallback((newSort: SortOption) => {
    setSortBy(newSort)
    fetchFeed(newSort)
  }, [fetchFeed])

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  const filteredPosts = filterPostsByType(posts, filter)

  return {
    posts: filteredPosts,
    loading,
    error,
    sortBy,
    filter,
    refreshFeed,
    applyFilter,
    changeSortOrder,
    totalPosts: posts.length
  }
}

/**
 * Hook for trending topics and hashtags
 */
export function useTrendingTopics() {
  const [trending, setTrending] = useState<TrendingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTrending = useCallback(async (limit: number = 5) => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/feed/trending?limit=${limit}`)
      if (!response.ok) throw new Error('Failed to fetch trending')

      const data = await response.json()
      setTrending(data.trending || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTrending()
  }, [fetchTrending])

  return {
    trending,
    loading,
    error,
    fetchTrending
  }
}

/**
 * Hook for discovery suggestions (people, hashtags, topics)
 */
export function useDiscoverySuggestions() {
  const [suggestions, setSuggestions] = useState<DiscoveryCard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSuggestions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/feed/discovery/suggestions')
      if (!response.ok) throw new Error('Failed to fetch suggestions')

      const data = await response.json()
      setSuggestions(data.suggestions || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const followSuggestion = useCallback(async (cardId: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/feed/discovery/suggestions/${cardId}/follow`, {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to follow')

      setSuggestions((prev) => prev.filter((s) => s.id !== cardId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  useEffect(() => {
    fetchSuggestions()
  }, [fetchSuggestions])

  return {
    suggestions,
    loading,
    error,
    fetchSuggestions,
    followSuggestion
  }
}

/**
 * Hook for search and search suggestions
 */
export function useSearchContent() {
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [searchResults, setSearchResults] = useState<Post[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  const fetchSuggestions = useCallback(
    async (query: string) => {
      if (query.length < 2) {
        setSuggestions([])
        return
      }

      try {
        setError(null)
        const response = await fetch(`/api/feed/search/suggestions?q=${encodeURIComponent(query)}`)
        if (!response.ok) throw new Error('Failed to fetch suggestions')

        const data = await response.json()
        setSuggestions(data.suggestions || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    []
  )

  const search = useCallback(async (query: string) => {
    try {
      setLoading(true)
      setError(null)
      setSearchQuery(query)

      const response = await fetch(`/api/feed/search?q=${encodeURIComponent(query)}`)
      if (!response.ok) throw new Error('Failed to search')

      const data = await response.json()
      setSearchResults(data.results || [])

      // Add to recent searches
      setRecentSearches((prev) => [query, ...prev.filter((s) => s !== query)].slice(0, 5))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const clearSearch = useCallback(() => {
    setSearchQuery('')
    setSearchResults([])
    setSuggestions([])
  }, [])

  const handleSearchInput = useCallback(
    (query: string) => {
      setSearchQuery(query)
      fetchSuggestions(query)
    },
    [fetchSuggestions])

  return {
    searchQuery,
    suggestions,
    searchResults,
    recentSearches,
    loading,
    error,
    search,
    handleSearchInput,
    clearSearch,
    fetchSuggestions
  }
}

/**
 * Hook for user interests and preferences
 */
export function useUserInterests() {
  const [interests, setInterests] = useState<UserInterests | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchInterests = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/feed/user-interests')
      if (!response.ok) throw new Error('Failed to fetch interests')

      const data = await response.json()
      setInterests(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const addInterest = useCallback(async (type: keyof UserInterests, value: string) => {
    try {
      setError(null)

      const response = await fetch('/api/feed/user-interests/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, value })
      })

      if (!response.ok) throw new Error('Failed to add interest')

      setInterests((prev) =>
        prev
          ? {
              ...prev,
              [type]: [...(prev[type] || []), value]
            }
          : null
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  const removeInterest = useCallback(async (type: keyof UserInterests, value: string) => {
    try {
      setError(null)

      const response = await fetch('/api/feed/user-interests/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, value })
      })

      if (!response.ok) throw new Error('Failed to remove interest')

      setInterests((prev) =>
        prev
          ? {
              ...prev,
              [type]: (prev[type] || []).filter((v) => v !== value)
            }
          : null
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  useEffect(() => {
    fetchInterests()
  }, [fetchInterests])

  return {
    interests,
    loading,
    error,
    fetchInterests,
    addInterest,
    removeInterest
  }
}

/**
 * Hook for feed engagement and analytics
 */
export function useFeedEngagement() {
  const [engagementData, setEngagementData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEngagementData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/feed/engagement-analytics')
      if (!response.ok) throw new Error('Failed to fetch engagement data')

      const data = await response.json()
      setEngagementData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const logEngagement = useCallback(async (postId: string, engagementType: string) => {
    try {
      await fetch('/api/feed/engagement-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, engagementType })
      })
    } catch (err) {
      console.error('Failed to log engagement', err)
    }
  }, [])

  useEffect(() => {
    fetchEngagementData()
  }, [fetchEngagementData])

  return {
    engagementData,
    loading,
    error,
    logEngagement,
    fetchEngagementData
  }
}

/**
 * Hook for hashtag exploration
 */
export function useHashtagExplorer() {
  const [hashtag, setHashtag] = useState<string | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const exploreHashtag = useCallback(async (tag: string) => {
    try {
      setLoading(true)
      setError(null)
      setHashtag(tag)

      const response = await fetch(`/api/feed/hashtags/${encodeURIComponent(tag)}`)
      if (!response.ok) throw new Error('Failed to fetch hashtag data')

      const data = await response.json()
      setPosts(data.posts || [])
      setStats(data.stats || {})
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const followHashtag = useCallback(async (tag: string) => {
    try {
      setError(null)

      const response = await fetch(`/api/feed/hashtags/${encodeURIComponent(tag)}/follow`, {
        method: 'POST'
      })

      if (!response.ok) throw new Error('Failed to follow hashtag')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  return {
    hashtag,
    posts,
    stats,
    loading,
    error,
    exploreHashtag,
    followHashtag
  }
}

/**
 * Hook for feed preferences
 */
export function useFeedPreferences() {
  const [preferences, setPreferences] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPreferences = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/feed/preferences')
      if (!response.ok) throw new Error('Failed to fetch preferences')

      const data = await response.json()
      setPreferences(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const updatePreferences = useCallback(async (updates: any) => {
    try {
      setError(null)

      const response = await fetch('/api/feed/preferences', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })

      if (!response.ok) throw new Error('Failed to update preferences')

      const data = await response.json()
      setPreferences(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    }
  }, [])

  useEffect(() => {
    fetchPreferences()
  }, [fetchPreferences])

  return {
    preferences,
    loading,
    error,
    fetchPreferences,
    updatePreferences
  }
}
