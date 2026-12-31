'use client'

import { useState, useCallback, useEffect } from 'react'
import type {
  Skill,
  Endorsement,
  SkillAssessment,
  AssessmentQuestion,
  SkillRecommendation,
  SkillBadge,
  SkillInsight,
  SkillCategory,
  SkillLevel
} from '@/lib/skills-utils'

/**
 * Hook for managing user skills
 */
export function useSkills(userId?: string) {
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSkills = useCallback(async () => {
    try {
      setLoading(true)
      const url = userId ? `/api/skills?userId=${userId}` : '/api/skills'
      const response = await fetch(url)
      if (!response.ok) throw new Error('Failed to fetch skills')
      const data = await response.json()
      setSkills(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchSkills()
  }, [fetchSkills])

  const addSkill = useCallback(async (skillData: {
    name: string
    category: SkillCategory
    level?: SkillLevel
    yearsOfExperience?: number
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(skillData)
      })
      if (!response.ok) throw new Error('Failed to add skill')
      const data = await response.json()
      setSkills((prev) => [...prev, data])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const updateSkill = useCallback(async (
    skillId: string,
    updates: Partial<Skill>
  ) => {
    try {
      const response = await fetch(`/api/skills/${skillId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      })
      if (!response.ok) throw new Error('Failed to update skill')
      const data = await response.json()
      setSkills((prev) => prev.map((s) => (s.id === skillId ? data : s)))
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const deleteSkill = useCallback(async (skillId: string) => {
    try {
      const response = await fetch(`/api/skills/${skillId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete skill')
      setSkills((prev) => prev.filter((s) => s.id !== skillId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const toggleFeatured = useCallback(async (skillId: string) => {
    try {
      const response = await fetch(`/api/skills/${skillId}/featured`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to toggle featured status')
      const data = await response.json()
      setSkills((prev) => prev.map((s) => (s.id === skillId ? data : s)))
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    skills,
    loading,
    error,
    addSkill,
    updateSkill,
    deleteSkill,
    toggleFeatured,
    refetch: fetchSkills
  }
}

/**
 * Hook for managing endorsements
 */
export function useEndorsements(skillId?: string, userId?: string) {
  const [endorsements, setEndorsements] = useState<Endorsement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEndorsements = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      if (skillId) params.append('skillId', skillId)
      if (userId) params.append('userId', userId)
      
      const url = `/api/endorsements?${params}`
      const response = await fetch(url)
      if (!response.ok) throw new Error('Failed to fetch endorsements')
      const data = await response.json()
      setEndorsements(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [skillId, userId])

  useEffect(() => {
    fetchEndorsements()
  }, [fetchEndorsements])

  const endorseSkill = useCallback(async (endorsementData: {
    skillId: string
    endorseeId: string
    relationship?: string
    message?: string
  }) => {
    try {
      setLoading(true)
      const response = await fetch('/api/endorsements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(endorsementData)
      })
      if (!response.ok) throw new Error('Failed to endorse skill')
      const data = await response.json()
      setEndorsements((prev) => [...prev, data])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const requestEndorsement = useCallback(async (requestData: {
    skillId: string
    requestToUserId: string
    message?: string
  }) => {
    try {
      const response = await fetch('/api/endorsements/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      })
      if (!response.ok) throw new Error('Failed to request endorsement')
      return await response.json()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const removeEndorsement = useCallback(async (endorsementId: string) => {
    try {
      const response = await fetch(`/api/endorsements/${endorsementId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to remove endorsement')
      setEndorsements((prev) => prev.filter((e) => e.id !== endorsementId))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    endorsements,
    loading,
    error,
    endorseSkill,
    requestEndorsement,
    removeEndorsement,
    refetch: fetchEndorsements
  }
}

/**
 * Hook for skill assessments
 */
export function useSkillAssessments(skillId?: string) {
  const [assessments, setAssessments] = useState<SkillAssessment[]>([])
  const [currentAssessment, setCurrentAssessment] = useState<SkillAssessment | null>(null)
  const [currentQuestion, setCurrentQuestion] = useState<AssessmentQuestion | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchAssessments = useCallback(async () => {
    try {
      setLoading(true)
      const url = skillId
        ? `/api/assessments?skillId=${skillId}`
        : '/api/assessments'
      const response = await fetch(url)
      if (!response.ok) throw new Error('Failed to fetch assessments')
      const data = await response.json()
      setAssessments(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [skillId])

  useEffect(() => {
    fetchAssessments()
  }, [fetchAssessments])

  const startAssessment = useCallback(async (assessmentId: string) => {
    try {
      setLoading(true)
      const response = await fetch(`/api/assessments/${assessmentId}/start`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to start assessment')
      const data = await response.json()
      setCurrentAssessment(data.assessment)
      setCurrentQuestion(data.firstQuestion)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const submitAnswer = useCallback(async (
    questionId: string,
    answer: number
  ) => {
    try {
      const response = await fetch(`/api/assessments/questions/${questionId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer })
      })
      if (!response.ok) throw new Error('Failed to submit answer')
      const data = await response.json()
      
      setCurrentAssessment(data.assessment)
      setCurrentQuestion(data.nextQuestion || null)
      
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const completeAssessment = useCallback(async (assessmentId: string) => {
    try {
      const response = await fetch(`/api/assessments/${assessmentId}/complete`, {
        method: 'POST'
      })
      if (!response.ok) throw new Error('Failed to complete assessment')
      const data = await response.json()
      
      setCurrentAssessment(null)
      setCurrentQuestion(null)
      setAssessments((prev) =>
        prev.map((a) => (a.id === assessmentId ? data : a))
      )
      
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  const retakeAssessment = useCallback(async (skillId: string) => {
    try {
      const response = await fetch(`/api/assessments/retake`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillId })
      })
      if (!response.ok) throw new Error('Failed to retake assessment')
      const data = await response.json()
      setAssessments((prev) => [...prev, data])
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      throw err
    }
  }, [])

  return {
    assessments,
    currentAssessment,
    currentQuestion,
    loading,
    error,
    startAssessment,
    submitAnswer,
    completeAssessment,
    retakeAssessment,
    refetch: fetchAssessments
  }
}

/**
 * Hook for skill recommendations
 */
export function useSkillRecommendations() {
  const [recommendations, setRecommendations] = useState<SkillRecommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/skills/recommendations')
        if (!response.ok) throw new Error('Failed to fetch recommendations')
        const data = await response.json()
        setRecommendations(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchRecommendations()
  }, [])

  const dismissRecommendation = useCallback(async (recommendationId: string) => {
    try {
      await fetch(`/api/skills/recommendations/${recommendationId}`, {
        method: 'DELETE'
      })
      setRecommendations((prev) => prev.filter((r) => r.id !== recommendationId))
    } catch (err) {
      console.error('Failed to dismiss recommendation:', err)
    }
  }, [])

  return {
    recommendations,
    loading,
    error,
    dismissRecommendation
  }
}

/**
 * Hook for skill badges
 */
export function useSkillBadges(userId?: string) {
  const [badges, setBadges] = useState<SkillBadge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchBadges = async () => {
      try {
        setLoading(true)
        const url = userId ? `/api/skills/badges?userId=${userId}` : '/api/skills/badges'
        const response = await fetch(url)
        if (!response.ok) throw new Error('Failed to fetch badges')
        const data = await response.json()
        setBadges(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchBadges()
  }, [userId])

  return {
    badges,
    loading,
    error
  }
}

/**
 * Hook for skill insights
 */
export function useSkillInsights(skillId?: string) {
  const [insights, setInsights] = useState<SkillInsight[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        setLoading(true)
        const url = skillId
          ? `/api/skills/insights?skillId=${skillId}`
          : '/api/skills/insights'
        const response = await fetch(url)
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
  }, [skillId])

  return {
    insights,
    loading,
    error
  }
}
