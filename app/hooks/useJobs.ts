/**
 * useJobs Hook
 * 
 * Custom hook for managing job-related operations
 */

'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Job } from '@prisma/client'

interface UseJobsOptions {
  limit?: number
  searchQuery?: string
  location?: string
  employmentType?: string
  jobType?: string
}

interface UseJobsReturn {
  jobs: Job[]
  loading: boolean
  error: string | null
  total: number
  offset: number
  hasMore: boolean
  refetch: () => Promise<void>
  loadMore: () => Promise<void>
}

export function useJobs(options: UseJobsOptions = {}): UseJobsReturn {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const limit = options.limit || 20

  const buildParams = useCallback(() => {
    const params = new URLSearchParams()
    params.set('limit', limit.toString())
    params.set('offset', offset.toString())
    if (options.searchQuery) params.set('q', options.searchQuery)
    if (options.location) params.set('location', options.location)
    if (options.employmentType) params.set('employmentType', options.employmentType)
    if (options.jobType) params.set('jobType', options.jobType)
    return params.toString()
  }, [limit, offset, options])

  const fetchJobs = useCallback(
    async (isLoadMore = false) => {
      if (!isLoadMore) setLoading(true)
      setError(null)

      try {
        const params = buildParams()
        const res = await fetch(`/api/jobs?${params}`)

        if (!res.ok) {
          throw new Error('Failed to fetch jobs')
        }

        const data = await res.json()
        setJobs(isLoadMore ? [...jobs, ...data.jobs] : data.jobs)
        setTotal(data.total)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setLoading(false)
      }
    },
    [jobs, buildParams])

  const refetch = useCallback(async () => {
    setOffset(0)
    await fetchJobs(false)
  }, [fetchJobs])

  const loadMore = useCallback(async () => {
    setOffset(prev => prev + limit)
    await fetchJobs(true)
  }, [limit, fetchJobs])

  useEffect(() => {
    fetchJobs(false)
  }, [
    options.searchQuery,
    options.location,
    options.employmentType,
    options.jobType,
  ])

  return {
    jobs,
    loading,
    error,
    total,
    offset,
    hasMore: jobs.length < total,
    refetch,
    loadMore
  }
}

/**
 * useJobApplications Hook
 * 
 * Manage user's job applications
 */

interface JobApplication {
  id: string
  jobId: string
  job: Job
  status: string
  appliedAt: string
  updatedAt: string
}

interface UseJobApplicationsReturn {
  applications: JobApplication[]
  loading: boolean
  error: string | null
  apply: (jobId: string, formData: FormData) => Promise<void>
  withdrawApplication: (applicationId: string) => Promise<void>
  refetch: () => Promise<void>
}

export function useJobApplications(): UseJobApplicationsReturn {
  const [applications, setApplications] = useState<JobApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchApplications = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/jobs/applications')
      if (!res.ok) throw new Error('Failed to fetch applications')

      const data = await res.json()
      setApplications(data.applications || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [])

  const apply = useCallback(
    async (jobId: string, formData: FormData) => {
      try {
        const res = await fetch(`/api/jobs/${jobId}/apply`, {
          method: 'POST',
          body: formData
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Failed to apply')
        }

        await fetchApplications()
      } catch (err) {
        throw err
      }
    },
    [fetchApplications])

  const withdrawApplication = useCallback(
    async (applicationId: string) => {
      try {
        const res = await fetch(`/api/jobs/applications/${applicationId}/withdraw`, {
          method: 'POST'
        })

        if (!res.ok) throw new Error('Failed to withdraw application')

        await fetchApplications()
      } catch (err) {
        throw err
      }
    },
    [fetchApplications])

  useEffect(() => {
    fetchApplications()
  }, [])

  return {
    applications,
    loading,
    error,
    apply,
    withdrawApplication,
    refetch: fetchApplications
  }
}

/**
 * useSavedJobs Hook
 * 
 * Manage user's saved jobs
 */

interface UseSavedJobsReturn {
  savedJobs: Job[]
  loading: boolean
  error: string | null
  saveJob: (jobId: string) => Promise<void>
  unsaveJob: (jobId: string) => Promise<void>
  isSaved: (jobId: string) => boolean
  refetch: () => Promise<void>
}

export function useSavedJobs(): UseSavedJobsReturn {
  const [savedJobs, setSavedJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSavedJobs = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/jobs/saved')
      if (!res.ok) throw new Error('Failed to fetch saved jobs')

      const data = await res.json()
      setSavedJobs(data.jobs || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [])

  const saveJob = useCallback(
    async (jobId: string) => {
      try {
        const res = await fetch(`/api/jobs/${jobId}/save`, {
          method: 'POST'
        })

        if (!res.ok) throw new Error('Failed to save job')

        await fetchSavedJobs()
      } catch (err) {
        throw err
      }
    },
    [fetchSavedJobs])

  const unsaveJob = useCallback(
    async (jobId: string) => {
      try {
        const res = await fetch(`/api/jobs/${jobId}/save`, {
          method: 'DELETE'
        })

        if (!res.ok) throw new Error('Failed to unsave job')

        await fetchSavedJobs()
      } catch (err) {
        throw err
      }
    },
    [fetchSavedJobs])

  const isSaved = useCallback(
    (jobId: string) => {
      return savedJobs.some(job => job.id === jobId)
    },
    [savedJobs])

  useEffect(() => {
    fetchSavedJobs()
  }, [])

  return {
    savedJobs,
    loading,
    error,
    saveJob,
    unsaveJob,
    isSaved,
    refetch: fetchSavedJobs
  }
}
