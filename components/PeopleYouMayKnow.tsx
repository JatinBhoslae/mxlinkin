'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Users } from 'lucide-react'

export interface SuggestionUser {
  id: string
  name?: string | null
  image?: string | null
  profile?: {
    headline?: string | null
    location?: string | null
  } | null
  mutualCount?: number
  reasons?: string[]
}

interface PeopleYouMayKnowProps {
  className?: string
  limit?: number
  title?: string
}

export function PeopleYouMayKnow({
  className = '',
  limit = 5,
  title = 'People you may know',
}: PeopleYouMayKnowProps) {
  const [suggestions, setSuggestions] = useState<SuggestionUser[]>([])
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [connectingIds, setConnectingIds] = useState<Set<string>>(new Set())
  const [connectedIds, setConnectedIds] = useState<Set<string>>(new Set())
  const [connectionErrors, setConnectionErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    const fetchSuggestions = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/users/suggestions')
        if (response.ok) {
          const data = await response.json()
          if (isMounted) {
            setSuggestions(data.suggestions || [])
          }
        }
      } catch (error) {
        console.error('Failed to fetch suggestions:', error)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void fetchSuggestions()
    return () => {
      isMounted = false
    }
  }, [])

  const handleDismiss = (id: string) => {
    setDismissed((prev) => new Set(prev).add(id))
  }

  const handleConnect = async (userId: string) => {
    if (connectingIds.has(userId) || connectedIds.has(userId)) return
    setConnectingIds((prev) => new Set(prev).add(userId))
    setConnectionErrors((prev) => {
      const next = { ...prev }
      delete next[userId]
      return next
    })
    try {
      const response = await fetch('/api/network/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toUserId: userId }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.error || 'Failed to send connection request.')
      }
      setConnectedIds((prev) => new Set(prev).add(userId))
    } catch (error) {
      console.error('Failed to connect:', error)
      setConnectionErrors((prev) => ({
        ...prev,
        [userId]: error instanceof Error ? error.message : 'Failed to send connection request.',
      }))
    } finally {
      setConnectingIds((prev) => {
        const next = new Set(prev)
        next.delete(userId)
        return next
      })
    }
  }

  const visibleSuggestions = suggestions.filter((s) => !dismissed.has(s.id)).slice(0, limit)

  return (
    <div className={`overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      <h3 className="text-sm font-semibold text-slate-900 mb-3">{title}</h3>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex gap-3 py-2 animate-pulse">
              <div className="h-12 w-12 rounded-full bg-slate-200 flex-shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-3/4 rounded bg-slate-200" />
                <div className="h-2.5 w-1/2 rounded bg-slate-200" />
                <div className="h-6 w-20 rounded-full bg-slate-200 mt-2" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleSuggestions.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {visibleSuggestions.map((person) => {
            const personName = person.name || 'MXLinkin Member'
            const personInitials = personName
              .split(' ')
              .map((part) => part.charAt(0))
              .slice(0, 2)
              .join('')
              .toUpperCase()
            const isConnected = connectedIds.has(person.id)
            const isConnecting = connectingIds.has(person.id)
            const connectionError = connectionErrors[person.id]

            return (
              <div key={person.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <Link href={`/profile/${person.id}`} className="flex-shrink-0">
                  <div className="relative h-12 w-12 overflow-hidden rounded-full bg-gradient-to-br from-[#0A66C2] to-[#004182] flex items-center justify-center text-sm font-bold text-white border border-slate-200">
                    {person.image ? (
                      <Image
                        src={person.image}
                        alt={personName}
                        width={48}
                        height={48}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      personInitials
                    )}
                  </div>
                </Link>

                <div className="flex-1 min-w-0">
                  <Link href={`/profile/${person.id}`} className="hover:underline">
                    <p className="truncate text-sm font-semibold text-slate-900 leading-snug">
                      {personName}
                    </p>
                  </Link>
                  <p className="line-clamp-2 text-xs text-slate-600 leading-snug mt-0.5">
                    {person.profile?.headline || 'MXLinkin member'}
                  </p>
                  {person.mutualCount !== undefined && person.mutualCount > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                      <Users className="h-3 w-3" />
                      <span>
                        {person.mutualCount} mutual connection{person.mutualCount > 1 ? 's' : ''}
                      </span>
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleConnect(person.id)}
                      disabled={isConnecting || isConnected}
                      className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
                        isConnected
                          ? 'border-slate-400 text-slate-500 cursor-default bg-slate-50'
                          : 'border-[#0A66C2] text-[#0A66C2] hover:bg-blue-50 cursor-pointer'
                      }`}
                    >
                      {isConnecting ? 'Connecting...' : isConnected ? 'Pending' : 'Connect'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDismiss(person.id)}
                      aria-label="Dismiss suggestion"
                      className="rounded-full px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                  {connectionError && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {connectionError}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-xs text-slate-500 py-2">No suggestions right now.</p>
      )}

      <div className="mt-3 border-t border-slate-100 pt-2 text-center">
        <Link
          href="/network"
          className="text-xs sm:text-sm font-semibold text-[#0A66C2] hover:text-[#004182] hover:underline"
        >
          See all recommendations →
        </Link>
      </div>
    </div>
  )
}
