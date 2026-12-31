/**
 * Search & Discovery System Hooks
 * Custom hooks for search, discovery, and talent search features
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useProfileImageSyncEffect } from '@/hooks/useSyncedImage'
import type {
  SearchResult,
  SearchFilters,
  TalentProfile,
  DiscoveryContent,
  SearchSuggestion
} from '@/lib/search-utils'

export interface UseSearchOptions {
  debounceMs?: number
}

export interface UseSearchReturn {
  query: string
  setQuery: (query: string) => void
  results: SearchResult[]
  loading: boolean
  error: string | null
  suggestions: SearchSuggestion[]
  recentSearches: string[]
  saveSearch: (query: string) => void
  clearRecentSearches: () => void
}

/**
 * useSearch Hook
 * Manages search functionality with suggestions and history
 */
export function useSearch(options: UseSearchOptions = {}): UseSearchReturn {
  const { debounceMs = 300 } = options
  const { data: session } = useSession()
  const [query, setQueryState] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([])
  const [recentSearches, setRecentSearches] = useState<string[]>([])

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('recentSearches')
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to parse recent searches:', e)
      }
    }
  }, [])

  // Debounced search
  useEffect(() => {
    if (!query.trim() || !session?.user?.id) {
      setResults([])
      setSuggestions([])
      return
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(
          `/api/search?q=${encodeURIComponent(query)}&limit=20`
        )

        if (!response.ok) throw new Error('Search failed')

        const data = await response.json()
        setResults(data.results || [])
        setSuggestions(data.suggestions || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed')
        setResults([])
      } finally {
        setLoading(false)
      }
    }, debounceMs)

    return () => clearTimeout(timer)
  }, [query, session?.user?.id, debounceMs])

  // Re-run search when any profile image changes so result avatars stay fresh
  useProfileImageSyncEffect(useCallback(() => {
    if (query.trim() && session?.user?.id) {
      setQueryState(query) // triggers the debounced search effect again
    }
  }, [query, session?.user?.id]))

  const setQuery = useCallback((value: string) => {
    setQueryState(value)
  }, [])

  const saveSearch = useCallback((searchQuery: string) => {
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s !== searchQuery)
      const updated = [searchQuery, ...filtered].slice(0, 10)
      localStorage.setItem('recentSearches', JSON.stringify(updated))
      return updated
    })
  }, [])

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([])
    localStorage.removeItem('recentSearches')
  }, [])

  return {
    query,
    setQuery,
    results,
    loading,
    error,
    suggestions,
    recentSearches,
    saveSearch,
    clearRecentSearches
  }
}

export interface UseTalentSearchOptions {
  limit?: number
}

export interface UseTalentSearchReturn {
  candidates: TalentProfile[]
  loading: boolean
  error: string | null
  filters: {
    skills: string[]
    experience: { min: number; max: number }
    location?: string
    availability?: string
  },
  updateFilters: (filters: Partial<UseTalentSearchReturn['filters']>) => Promise<void>
  refreshCandidates: () => Promise<void>
  saveTalent: (candidateId: string) => Promise<void>
  unsaveTalent: (candidateId: string) => Promise<void>
}

/**
 * useTalentSearch Hook
 * Manages talent search and filtering
 */
export function useTalentSearch(options: UseTalentSearchOptions = {}): UseTalentSearchReturn {
  const { limit = 20 } = options
  const { data: session } = useSession()
  const [candidates, setCandidates] = useState<TalentProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    skills: [] as string[],
    experience: { min: 0, max: 50 },
    location: undefined as string | undefined,
    availability: undefined as string | undefined
  })

  const fetchCandidates = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      params.append('limit', limit.toString())
      if (filters.skills.length > 0) params.append('skills', filters.skills.join(','))
      if (filters.experience) {
        params.append('minExp', filters.experience.min.toString())
        params.append('maxExp', filters.experience.max.toString())
      }
      if (filters.location) params.append('location', filters.location)
      if (filters.availability) params.append('availability', filters.availability)

      const response = await fetch(`/api/talent/search?${params}`)

      if (!response.ok) throw new Error('Failed to fetch candidates')

      const data = await response.json()
      setCandidates(data.candidates)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch candidates')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, limit, filters])

  useEffect(() => {
    fetchCandidates()
  }, [session?.user?.id])

  const updateFilters = useCallback(
    async (newFilters: Partial<typeof filters>) => {
      setFilters(prev => ({ ...prev, ...newFilters }))
      await fetchCandidates()
    },
    [fetchCandidates])

  const refreshCandidates = useCallback(async () => {
    await fetchCandidates()
  }, [fetchCandidates])

  const saveTalent = useCallback(
    async (candidateId: string) => {
      try {
        const response = await fetch(`/api/talent/${candidateId}/save`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to save talent')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save talent')
      }
    },
    []
  )

  const unsaveTalent = useCallback(
    async (candidateId: string) => {
      try {
        const response = await fetch(`/api/talent/${candidateId}/save`, {
          method: 'DELETE'
        })

        if (!response.ok) throw new Error('Failed to unsave talent')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to unsave talent')
      }
    },
    []
  )

  return {
    candidates,
    loading,
    error,
    filters,
    updateFilters,
    refreshCandidates,
    saveTalent,
    unsaveTalent
  }
}

export interface UseDiscoveryOptions {
  limit?: number
}

export interface UseDiscoveryReturn {
  content: DiscoveryContent[]
  loading: boolean
  error: string | null
  trending: DiscoveryContent[]
  refreshDiscovery: () => Promise<void>
}

/**
 * useDiscovery Hook
 * Manages discovery recommendations and trending content
 */
export function useDiscovery(options: UseDiscoveryOptions = {}): UseDiscoveryReturn {
  const { limit = 15 } = options
  const { data: session } = useSession()
  const [content, setContent] = useState<DiscoveryContent[]>([])
  const [trending, setTrending] = useState<DiscoveryContent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDiscovery = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const [contentRes, trendingRes] = await Promise.all([
        fetch(`/api/discovery/recommendations?limit=${limit}`),
        fetch(`/api/discovery/trending?limit=${limit}`),
      ])

      if (!contentRes.ok || !trendingRes.ok) {
        throw new Error('Failed to fetch discovery content')
      }

      const contentData = await contentRes.json()
      const trendingData = await trendingRes.json()

      setContent(contentData.content)
      setTrending(trendingData.content)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch discovery content')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, limit])

  useEffect(() => {
    fetchDiscovery()
  }, [session?.user?.id])

  const refreshDiscovery = useCallback(async () => {
    await fetchDiscovery()
  }, [fetchDiscovery])

  return {
    content,
    loading,
    error,
    trending,
    refreshDiscovery
  }
}
