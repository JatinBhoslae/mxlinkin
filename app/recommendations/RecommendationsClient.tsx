'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import { ChevronDown, Star, MessageCircle, Share2, ThumbsUp, MessageSquare, Zap } from 'lucide-react'
import Link from 'next/link'

interface Recommendation {
  id: string,
  giverName: string,
  giverTitle: string,
  giverImage: string,
  relationship: string,
  content: string,
  isPublic: boolean,
  createdAt: string,
  upvotes: number,
  replies: number
}

export function RecommendationsClient() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'received' | 'given'>('received')
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set())
  const [stats, setStats] = useState({ total: 0, public: 0, recent: 0 })

  useEffect(() => {
    fetchRecommendations()
  }, [activeTab])

  const fetchRecommendations = async () => {
    try {
      setLoading(true)
      
      const response = await fetch(`/api/user/recommendations?type=${activeTab === 'received' ? 'received' : 'given'}`)
      
      if (!response.ok) {
        console.error('Failed to fetch recommendations')
        return
      }

      const data = await response.json()
      const recs = data.recommendations || []

      setRecommendations(recs)
      
      // Calculate stats from real data
      const now = new Date()
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      
      setStats({
        total: recs.length,
        public: recs.filter((r: Recommendation) => r.isPublic !== false).length,
        recent: recs.filter((r: Recommendation) => new Date(r.createdAt) >= thirtyDaysAgo).length
      })
    } catch (error) {
      console.error('Failed to fetch recommendations:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleLike = (id: string) => {
    setLikedIds(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const displayRecs = useMemo(() => {
    if (activeTab === 'received') {
      return recommendations
    } else {
      return recommendations.slice(0, 3) // Mock "given" recommendations
    }
  }, [recommendations, activeTab])

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-5/6"></div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header Section */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Recommendations</h1>
        <p className="text-gray-600">Professional endorsements and feedback from your network</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 mb-1">Total Recommendations</p>
          <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 mb-1">Public Recommendations</p>
          <p className="text-3xl font-bold text-blue-700">{stats.public}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 mb-1">Recent (30 days)</p>
          <p className="text-3xl font-bold text-green-700">{stats.recent}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 mb-8">
        <Link href="/recommendations/requests">
          <button className="px-4 py-2 bg-white border border-gray-200 rounded-full font-semibold text-gray-900 hover:bg-gray-50 transition">
            Manage Requests
          </button>
        </Link>
        <Link href="/recommendations/given">
          <button className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition">
            Write Recommendation
          </button>
        </Link>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <div className="flex gap-8">
          <button
            onClick={() => setActiveTab('received')}
            className={`py-3 px-1 font-semibold text-sm border-b-2 transition ${
              activeTab === 'received'
                ? 'border-gray-900 text-gray-900'
                : 'border-transparent text-gray-600'
            }`}
          >
            Received
          </button>
          <button
            onClick={() => setActiveTab('given')}
            className={`py-3 px-1 font-semibold text-sm border-b-2 transition ${
              activeTab === 'given'
                ? 'border-gray-900 text-gray-900'
                : 'border-transparent text-gray-600'
            }`}
          >
            Given
          </button>
        </div>
      </div>

      {/* Recommendations List */}
      <div className="space-y-4">
        {displayRecs.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <Star className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">
              {activeTab === 'received'
                ? 'No recommendations received yet'
                : 'No recommendations given yet'}
            </p>
            {activeTab === 'received' && (
              <p className="text-sm text-gray-500 mt-2">
                Ask colleagues to recommend you
              </p>
            )}
          </div>
        ) : (
          displayRecs.map(rec => (
            <div
              key={rec.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <img
                    src={rec.giverImage}
                    alt={rec.giverName}
                    className="w-12 h-12 rounded-full bg-gray-200"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">{rec.giverName}</p>
                    <p className="text-sm text-gray-600">{rec.giverTitle}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {rec.relationship} • {new Date(rec.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {!rec.isPublic && (
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-semibold text-gray-700">
                    Private
                  </span>
                )}
              </div>

              {/* Content */}
              <p className="text-gray-700 mb-6 leading-relaxed">
                "{rec.content}"
              </p>

              {/* Actions */}
              <div className="flex items-center gap-6 pt-4 border-t border-gray-200">
                <button
                  onClick={() => handleLike(rec.id)}
                  className={`flex items-center gap-2 text-sm font-semibold transition ${
                    likedIds.has(rec.id)
                      ? 'text-blue-700'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>{rec.upvotes + (likedIds.has(rec.id) ? 1 : 0)}</span>
                </button>
                <button className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition">
                  <MessageSquare className="w-4 h-4" />
                  <span>{rec.replies}</span>
                </button>
                <button className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition">
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-8">
        <div className="flex items-start gap-4">
          <Zap className="w-6 h-6 text-blue-700 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-semibold text-blue-900 mb-2">Recommendations Tips</h3>
            <p className="text-sm text-blue-800">
              Strong recommendations highlight your skills and work style. Ask managers, colleagues, and direct reports to write recommendations. You can make any recommendation public or private.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
