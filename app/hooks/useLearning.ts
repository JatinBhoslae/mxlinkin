/**
 * Learning System Hooks
 * Custom hooks for managing courses, enrollments, and progress
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type { Course, Enrollment, LessonProgress, Certificate } from '@/lib/learning-utils'

export interface UseCoursesOptions {
  category?: string
  level?: 'beginner' | 'intermediate' | 'advanced'
  limit?: number
}

export interface UseCoursesReturn {
  courses: Course[]
  loading: boolean
  error: string | null
  enrollInCourse: (courseId: string) => Promise<void>
  searchCourses: (query: string) => Promise<void>
}

/**
 * useCourses Hook
 * Manages course discovery and enrollment
 */
export function useCourses(options: UseCoursesOptions = {}): UseCoursesReturn {
  const { data: session } = useSession()
  const { category, level, limit = 20 } = options
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCourses = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      if (category) params.append('category', category)
      if (level) params.append('level', level)
      params.append('limit', limit.toString())

      const response = await fetch(`/api/courses?${params}`)

      if (!response.ok) throw new Error('Failed to fetch courses')

      const data = await response.json()
      setCourses(data.courses)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch courses')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id, category, level, limit])

  useEffect(() => {
    fetchCourses()
  }, [session?.user?.id, category, level])

  const enrollInCourse = useCallback(
    async (courseId: string) => {
      try {
        const response = await fetch(`/api/courses/${courseId}/enroll`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to enroll in course')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to enroll')
        throw err
      }
    },
    []
  )

  const searchCourses = useCallback(
    async (query: string) => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/courses/search?q=${encodeURIComponent(query)}`)

        if (!response.ok) throw new Error('Search failed')

        const data = await response.json()
        setCourses(data.courses)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return {
    courses,
    loading,
    error,
    enrollInCourse,
    searchCourses
  }
}

export interface UseEnrollmentsReturn {
  enrollments: Enrollment[]
  loading: boolean
  error: string | null
  refreshEnrollments: () => Promise<void>
  dropCourse: (enrollmentId: string) => Promise<void>
}

/**
 * useEnrollments Hook
 * Manages user's course enrollments
 */
export function useEnrollments(): UseEnrollmentsReturn {
  const { data: session } = useSession()
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEnrollments = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/learning/enrollments')

      if (!response.ok) throw new Error('Failed to fetch enrollments')

      const data = await response.json()
      setEnrollments(data.enrollments)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch enrollments')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  useEffect(() => {
    fetchEnrollments()
  }, [session?.user?.id])

  const refreshEnrollments = useCallback(async () => {
    await fetchEnrollments()
  }, [fetchEnrollments])

  const dropCourse = useCallback(
    async (enrollmentId: string) => {
      try {
        const response = await fetch(`/api/learning/enrollments/${enrollmentId}`, {
          method: 'DELETE'
        })

        if (!response.ok) throw new Error('Failed to drop course')

        setEnrollments(prev => prev.filter(e => e.id !== enrollmentId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to drop course')
      }
    },
    []
  )

  return {
    enrollments,
    loading,
    error,
    refreshEnrollments,
    dropCourse
  }
}

export interface UseLearningProgressOptions {
  courseId: string
}

export interface UseLearningProgressReturn {
  progress: LessonProgress[]
  overallProgress: number
  loading: boolean
  error: string | null
  updateProgress: (lessonId: string, progress: number) => Promise<void>
  completeLesson: (lessonId: string) => Promise<void>
}

/**
 * useLearningProgress Hook
 * Tracks progress for a specific course
 */
export function useLearningProgress(
  options: UseLearningProgressOptions
): UseLearningProgressReturn {
  const { data: session } = useSession()
  const { courseId } = options
  const [progress, setProgress] = useState<LessonProgress[]>([])
  const [overallProgress, setOverallProgress] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!courseId || !session?.user?.id) return

    const fetchProgress = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await fetch(`/api/courses/${courseId}/progress`)

        if (!response.ok) throw new Error('Failed to fetch progress')

        const data = await response.json()
        setProgress(data.progress)
        setOverallProgress(data.overallProgress)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch progress')
      } finally {
        setLoading(false)
      }
    }

    fetchProgress()
  }, [courseId, session?.user?.id])

  const updateProgress = useCallback(
    async (lessonId: string, progressValue: number) => {
      try {
        const response = await fetch(`/api/courses/${courseId}/lessons/${lessonId}/progress`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ progress: progressValue })
        })

        if (!response.ok) throw new Error('Failed to update progress')

        const data = await response.json()
        setProgress(prev =>
          prev.map(p => (p.lessonId === lessonId ? data.progress : p))
        )
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update progress')
      }
    },
    [courseId])

  const completeLesson = useCallback(
    async (lessonId: string) => {
      try {
        const response = await fetch(`/api/courses/${courseId}/lessons/${lessonId}/complete`, {
          method: 'POST'
        })

        if (!response.ok) throw new Error('Failed to complete lesson')

        const data = await response.json()
        setProgress(prev =>
          prev.map(p => (p.lessonId === lessonId ? data.progress : p))
        )
        setOverallProgress(data.overallProgress)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to complete lesson')
      }
    },
    [courseId])

  return {
    progress,
    overallProgress,
    loading,
    error,
    updateProgress,
    completeLesson
  }
}
