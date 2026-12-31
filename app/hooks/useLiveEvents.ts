/**
 * Live Events & Webinars Hooks
 */

'use client'

import { useState, useCallback, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import type { LiveEvent, EventRegistration, EventAnalytics, EventPoll, EventQuestion } from '@/lib/live-events-utils'
import { sortEvents, filterEvents } from '@/lib/live-events-utils'

/**
 * useLiveEvents Hook
 * Manage live events and webinars
 */
export function useLiveEvents() {
  const { data: session } = useSession()
  const [events, setEvents] = useState<LiveEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/events/live')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to fetch events')
      setEvents(data.events || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  const createEvent = useCallback(
    async (eventData: Partial<LiveEvent>) => {
      try {
        const res = await fetch('/api/events/live', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(eventData)
        })
        if (!res.ok) throw new Error('Failed to create event')
        await fetchEvents()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchEvents])

  const updateEvent = useCallback(
    async (eventId: string, updates: Partial<LiveEvent>) => {
      try {
        const res = await fetch(`/api/events/live/${eventId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        })
        if (!res.ok) throw new Error('Failed to update event')
        await fetchEvents()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    [fetchEvents])

  const deleteEvent = useCallback(
    async (eventId: string) => {
      try {
        const res = await fetch(`/api/events/live/${eventId}`, { method: 'DELETE' })
        if (!res.ok) throw new Error('Failed to delete event')
        setEvents((prev) => prev.filter((e) => e.id !== eventId))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error')
      }
    },
    []
  )

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  return {
    events,
    loading,
    error,
    createEvent,
    updateEvent,
    deleteEvent,
    refreshEvents: fetchEvents
  }
}

/**
 * useEventRegistration Hook
 * Manage event registrations
 */
export function useEventRegistration(eventId: string) {
  const { data: session } = useSession()
  const [registration, setRegistration] = useState<EventRegistration | null>(null)
  const [registrations, setRegistrations] = useState<EventRegistration[]>([])
  const [loading, setLoading] = useState(true)

  const fetchRegistration = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      const res = await fetch(`/api/events/live/${eventId}/registration`)
      const data = await res.json()
      if (res.ok) {
        setRegistration(data.registration)
      }
    } catch (err) {
      console.error('Failed to fetch registration:', err)
    } finally {
      setLoading(false)
    }
  }, [eventId, session?.user?.id])

  const fetchAllRegistrations = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/live/${eventId}/registrations`)
      const data = await res.json()
      if (res.ok) {
        setRegistrations(data.registrations || [])
      }
    } catch (err) {
      console.error('Failed to fetch registrations:', err)
    }
  }, [eventId])

  const register = useCallback(
    async (questions?: { question: string; answer: string; required: boolean }[]) => {
      try {
        const res = await fetch(`/api/events/live/${eventId}/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questions })
        })
        if (!res.ok) throw new Error('Failed to register')
        await fetchRegistration()
      } catch (err) {
        throw err
      }
    },
    [eventId, fetchRegistration])

  const cancelRegistration = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/live/${eventId}/registration`, {
        method: 'DELETE'
      })
      if (!res.ok) throw new Error('Failed to cancel registration')
      setRegistration(null)
    } catch (err) {
      throw err
    }
  }, [eventId])

  useEffect(() => {
    fetchRegistration()
  }, [fetchRegistration])

  return {
    registration,
    registrations,
    loading,
    register,
    cancelRegistration,
    fetchAllRegistrations
  }
}

/**
 * useEventAnalytics Hook
 * Track event analytics and metrics
 */
export function useEventAnalytics(eventId: string) {
  const [analytics, setAnalytics] = useState<EventAnalytics | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/events/live/${eventId}/analytics`)
      const data = await res.json()
      if (res.ok) {
        setAnalytics(data.analytics)
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err)
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  return { analytics, loading, refreshAnalytics: fetchAnalytics }
}

/**
 * useEventPolls Hook
 * Manage event polls
 */
export function useEventPolls(eventId: string) {
  const [polls, setPolls] = useState<EventPoll[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPolls = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/events/live/${eventId}/polls`)
      const data = await res.json()
      if (res.ok) {
        setPolls(data.polls || [])
      }
    } catch (err) {
      console.error('Failed to fetch polls:', err)
    } finally {
      setLoading(false)
    }
  }, [eventId])

  const createPoll = useCallback(
    async (question: string, options: string[]) => {
      try {
        const res = await fetch(`/api/events/live/${eventId}/polls`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, options })
        })
        if (!res.ok) throw new Error('Failed to create poll')
        await fetchPolls()
      } catch (err) {
        throw err
      }
    },
    [eventId, fetchPolls])

  const vote = useCallback(
    async (pollId: string, optionId: string) => {
      try {
        const res = await fetch(`/api/events/live/${eventId}/polls/${pollId}/vote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ optionId })
        })
        if (!res.ok) throw new Error('Failed to vote')
        await fetchPolls()
      } catch (err) {
        throw err
      }
    },
    [eventId, fetchPolls])

  useEffect(() => {
    fetchPolls()
  }, [fetchPolls])

  return { polls, loading, createPoll, vote }
}

/**
 * useEventQuestions Hook
 * Manage Q&A
 */
export function useEventQuestions(eventId: string) {
  const [questions, setQuestions] = useState<EventQuestion[]>([])
  const [loading, setLoading] = useState(true)

  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/events/live/${eventId}/questions`)
      const data = await res.json()
      if (res.ok) {
        setQuestions(data.questions || [])
      }
    } catch (err) {
      console.error('Failed to fetch questions:', err)
    } finally {
      setLoading(false)
    }
  }, [eventId])

  const askQuestion = useCallback(
    async (question: string) => {
      try {
        const res = await fetch(`/api/events/live/${eventId}/questions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question })
        })
        if (!res.ok) throw new Error('Failed to ask question')
        await fetchQuestions()
      } catch (err) {
        throw err
      }
    },
    [eventId, fetchQuestions])

  const upvoteQuestion = useCallback(
    async (questionId: string) => {
      try {
        const res = await fetch(
          `/api/events/live/${eventId}/questions/${questionId}/upvote`,
          { method: 'POST' }
        )
        if (!res.ok) throw new Error('Failed to upvote')
        await fetchQuestions()
      } catch (err) {
        throw err
      }
    },
    [eventId, fetchQuestions])

  const answerQuestion = useCallback(
    async (questionId: string, answer: string) => {
      try {
        const res = await fetch(
          `/api/events/live/${eventId}/questions/${questionId}/answer`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ answer })
          }
        )
        if (!res.ok) throw new Error('Failed to answer')
        await fetchQuestions()
      } catch (err) {
        throw err
      }
    },
    [eventId, fetchQuestions])

  useEffect(() => {
    fetchQuestions()
  }, [fetchQuestions])

  return { questions, loading, askQuestion, upvoteQuestion, answerQuestion }
}
