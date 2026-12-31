'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Users, UserPlus, X } from 'lucide-react'
import Link from 'next/link'

interface Suggestion {
  id: string
  name: string
  email: string
  image?: string
  mutualConnections: number
}

export default function PeopleYouMayKnowClient() {
  const { data: session } = useSession()
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [connectingId, setConnectingId] = useState<string | null>(null)

  useEffect(() => {
    fetchSuggestions()
  }, [session?.user?.id])

  const fetchSuggestions = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/network/suggestions?limit=12')
      const data = await res.json()
      setSuggestions(data.suggestions || [])
    } catch (error) {
      console.error('Failed to fetch suggestions:', error)
      setSuggestions([])
    } finally {
      setLoading(false)
    }
  }

  // QA remediation (handleConnect): persistent connection request actions.
  const handleConnect = async (id: string) => {
    try {
      setConnectingId(id)
      const res = await fetch('/api/network/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ toUserId: id }) })
      if (!res.ok) throw new Error((await res.json()).error || 'Connection request failed')
      setSuggestions(suggestions.filter(s => s.id !== id))
    } catch (error) {
      console.error('Failed to connect:', error)
      alert(error instanceof Error ? error.message : 'Connection request failed')
    } finally {
      setConnectingId(null)
    }
  }

  const handleDismiss = (id: string) => {
    setSuggestions(suggestions.filter(s => s.id !== id))
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-4 md:px-6 py-6">
        <div className="grid md:grid-cols-3 gap-4">
          {[...Array(9)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-4 md:px-6 py-6 w-full">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">People You May Know</h1>
          <p className="text-gray-600">Expand your network with recommended connections</p>
        </div>
        <Link href="/network">
          <button className="px-4 py-2 border border-gray-300 bg-white text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition">
            Back to Network
          </button>
        </Link>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-blue-700 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-blue-900 mb-1">Discover new connections</p>
            <p className="text-sm text-blue-700">
              These suggestions are based on your network and mutual connections. Connect with people who can help you grow professionally.
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-gray-600 mb-1">Suggested Connections</p>
            <p className="text-4xl font-bold text-gray-900">{suggestions.length}</p>
          </div>
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <UserPlus className="w-8 h-8 text-blue-700" />
          </div>
        </div>
      </div>

      {/* Suggestions Grid */}
      {suggestions.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suggestions.map(suggestion => (
            <div
              key={suggestion.id}
              className="bg-white rounded-lg border border-gray-200 hover:shadow-md hover:border-gray-300 transition relative"
            >
              {/* Dismiss Button */}
              <button
                onClick={() => handleDismiss(suggestion.id)}
                className="absolute top-3 right-3 p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 rounded-lg transition"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="p-6">
                {/* Avatar */}
                <div className="flex justify-center mb-4">
                  <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-2xl overflow-hidden">
                    {suggestion.image ? (
                      <img
                        src={suggestion.image}
                        alt={suggestion.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      suggestion.name.charAt(0).toUpperCase()
                    )}
                  </div>
                </div>

                {/* Profile Info */}
                <div className="text-center mb-4">
                  <Link href={`/profiles/${suggestion.id}`}>
                    <h3 className="font-bold text-gray-900 hover:text-blue-700 transition mb-1">
                      {suggestion.name}
                    </h3>
                  </Link>
                  <p className="text-sm text-gray-600 mb-2 line-clamp-2">{suggestion.email}</p>
                </div>

                {/* Reason */}
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-700 flex items-center justify-center gap-2">
                    <Users className="w-3 h-3" />
                    <span className="font-semibold">{suggestion.mutualConnections} Mutual Connections</span>
                  </p>
                </div>

                {/* Mutual Connections */}
                <div className="mb-4 text-center">
                  <p className="text-xs text-gray-500">
                    {suggestion.mutualConnections} connection{suggestion.mutualConnections !== 1 ? 's' : ''} in common
                  </p>
                </div>

                {/* Connect Button */}
                <button
                  onClick={() => handleConnect(suggestion.id)}
                  disabled={connectingId === suggestion.id}
                  className="w-full px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition shadow-sm flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Connect
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 font-medium mb-2">No suggestions available</p>
          <p className="text-sm text-gray-500 mb-6">
            Check back later for new connection recommendations
          </p>
          <Link href="/network">
            <button className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition inline-block">
              View Your Network
            </button>
          </Link>
        </div>
      )}
    </main>
  )
}
