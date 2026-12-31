'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'

// Types for hooks
interface Profile {
  id: string
  userId: string
  headline: string
  about?: string
  photoUrl?: string
  bannerUrl?: string
  location?: string
  email?: string
  website?: string
  customUrl?: string
  viewCount: number
  completeness: number
  createdAt: string
  updatedAt: string
}

interface FetchOptions {
  userId?: string
}

interface HookResult<T> {
  data: T | null
  loading: boolean
  error: Error | null
}

/**
 * useProfile - Fetch and manage user profile
 * @param options - Optional userId (defaults to current user)
 */
export function useProfile(options?: FetchOptions): HookResult<Profile> & {
  refreshProfile: () => Promise<void>
  updateProfile: (data: Partial<Profile>) => Promise<Profile>
  deleteProfile: () => Promise<void>
} {
  const { data: session } = useSession()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const userId = options?.userId || session?.user?.id

  const fetchProfile = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const response = await fetch(`/api/profile/${userId}`)
      if (!response.ok) throw new Error('Failed to fetch profile')
      const data = await response.json()
      setProfile(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [userId])

  const refreshProfile = useCallback(async () => {
    await fetchProfile()
  }, [fetchProfile])

  const updateProfile = useCallback(
    async (data: Partial<Profile>): Promise<Profile> => {
      if (!userId) throw new Error('No user ID')
      try {
        const response = await fetch(`/api/profile/${userId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        if (!response.ok) throw new Error('Failed to update profile')
        const updated = await response.json()
        setProfile(updated)
        return updated
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    [userId])

  const deleteProfile = useCallback(async () => {
    if (!userId) throw new Error('No user ID')
    try {
      const response = await fetch(`/api/profile/${userId}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Failed to delete profile')
      setProfile(null)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      throw error
    }
  }, [userId])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  return {
    data: profile,
    loading,
    error,
    refreshProfile,
    updateProfile,
    deleteProfile
  }
}

/**
 * useRecommendations - Manage user recommendations
 */
interface Recommendation {
  id: string
  content: string
  giverName: string
  giverTitle?: string
  giverImage?: string
  relationship: string
  isPublic: boolean
  createdAt: string
  upvotes: number
}

export function useRecommendations(
  userId?: string
): HookResult<Recommendation[]> & {
  requestRecommendation: (message?: string) => Promise<void>
  writeRecommendation: (
    receiverId: string,
    content: string,
    relationship: string
  ) => Promise<Recommendation>
  deleteRecommendation: (id: string) => Promise<void>
  toggleRecommendationVisibility: (id: string, isPublic: boolean) => Promise<void>
} {
  const { data: session } = useSession()
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const profileUserId = userId || session?.user?.id

  const fetchRecommendations = useCallback(async () => {
    if (!profileUserId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/profile/${profileUserId}/recommendations`)
      if (!response.ok) throw new Error('Failed to fetch recommendations')
      const data = await response.json()
      setRecommendations(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [profileUserId])

  const requestRecommendation = useCallback(
    async (message?: string) => {
      if (!profileUserId) throw new Error('No user ID')
      try {
        const response = await fetch(
          `/api/profile/${profileUserId}/recommendations/request`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
          }
        )
        if (!response.ok) throw new Error('Failed to request recommendation')
        await fetchRecommendations()
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    [profileUserId, fetchRecommendations])

  const writeRecommendation = useCallback(
    async (
      receiverId: string,
      content: string,
      relationship: string
    ): Promise<Recommendation> => {
      try {
        const response = await fetch(`/api/profile/${receiverId}/recommendations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content, relationship })
        })
        if (!response.ok) throw new Error('Failed to write recommendation')
        const rec = await response.json()
        setRecommendations(prev => [...prev, rec])
        return rec
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    []
  )

  const deleteRecommendation = useCallback(async (id: string) => {
    try {
      const response = await fetch(`/api/profile/recommendations/${id}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete recommendation')
      setRecommendations(prev => prev.filter(r => r.id !== id))
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error')
      setError(error)
      throw error
    }
  }, [])

  const toggleRecommendationVisibility = useCallback(
    async (id: string, isPublic: boolean) => {
      try {
        const response = await fetch(`/api/profile/recommendations/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isPublic })
        })
        if (!response.ok) throw new Error('Failed to update recommendation')
        const updated = await response.json()
        setRecommendations(prev =>
          prev.map(r => (r.id === id ? updated : r))
        )
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    []
  )

  useEffect(() => {
    fetchRecommendations()
  }, [fetchRecommendations])

  return {
    data: recommendations,
    loading,
    error,
    requestRecommendation,
    writeRecommendation,
    deleteRecommendation,
    toggleRecommendationVisibility
  }
}

/**
 * useEndorsements - Manage skill endorsements
 */
interface SkillWithEndorsements {
  id: string
  name: string
  endorsementCount: number
  endorsedBy: Array<{ name: string; image?: string }>
}

export function useEndorsements(
  userId?: string
): HookResult<SkillWithEndorsements[]> & {
  endorseSkill: (skillId: string) => Promise<void>
  removeEndorsement: (skillId: string) => Promise<void>
  removeSkill: (skillId: string) => Promise<void>
} {
  const { data: session } = useSession()
  const [skills, setSkills] = useState<SkillWithEndorsements[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const profileUserId = userId || session?.user?.id

  const fetchEndorsements = useCallback(async () => {
    if (!profileUserId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/profile/${profileUserId}/skills`)
      if (!response.ok) throw new Error('Failed to fetch endorsements')
      const data = await response.json()
      setSkills(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [profileUserId])

  const endorseSkill = useCallback(
    async (skillId: string) => {
      try {
        const response = await fetch(`/api/profile/skills/${skillId}/endorse`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        })
        if (!response.ok) throw new Error('Failed to endorse skill')
        await fetchEndorsements()
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    [fetchEndorsements])

  const removeEndorsement = useCallback(
    async (skillId: string) => {
      try {
        const response = await fetch(`/api/profile/skills/${skillId}/endorse`, {
          method: 'DELETE'
        })
        if (!response.ok) throw new Error('Failed to remove endorsement')
        await fetchEndorsements()
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    [fetchEndorsements])

  const removeSkill = useCallback(
    async (skillId: string) => {
      try {
        const response = await fetch(`/api/profile/skills/${skillId}`, {
          method: 'DELETE'
        })
        if (!response.ok) throw new Error('Failed to remove skill')
        setSkills(prev => prev.filter(s => s.id !== skillId))
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        setError(error)
        throw error
      }
    },
    []
  )

  useEffect(() => {
    fetchEndorsements()
  }, [fetchEndorsements])

  return {
    data: skills,
    loading,
    error,
    endorseSkill,
    removeEndorsement,
    removeSkill
  }
}

/**
 * useProfileCompletion - Track profile completeness progress
 */
interface CompletionInfo {
  percentage: number
  completedSections: string[]
  missingSections: string[]
  level: string
  suggestedAction: string
}

export function useProfileCompletion(
  userId?: string
): HookResult<CompletionInfo> & {
  refreshCompletion: () => Promise<void>
} {
  const { data: session } = useSession()
  const [completion, setCompletion] = useState<CompletionInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const profileUserId = userId || session?.user?.id

  const fetchCompletion = useCallback(async () => {
    if (!profileUserId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/profile/${profileUserId}/completeness`)
      if (!response.ok) throw new Error('Failed to fetch completion')
      const data = await response.json()
      setCompletion(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
    } finally {
      setLoading(false)
    }
  }, [profileUserId])

  const refreshCompletion = useCallback(async () => {
    await fetchCompletion()
  }, [fetchCompletion])

  useEffect(() => {
    fetchCompletion()
  }, [fetchCompletion])

  return {
    data: completion,
    loading,
    error,
    refreshCompletion
  }
}
