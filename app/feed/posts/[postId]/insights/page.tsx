'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import Link from 'next/link'

interface PostInsights {
  postId: string,
  content: string,
  createdAt: string,
  impressions: number,
  uniqueViewers: number,
  clicks: number,
  reactions: {
    total: number,
    byType: { like: number; celebrate: number; support: number; love: number; insightful: number; funny: number }
  },
  comments: number,
  shares: number,
  saves: number,
  engagementRate: number,
  reach: number,
  viewsOverTime: Array<{ date: string; views: number }>,
  topViewers: Array<{
    id: string,
    name: string,
    headline: string
    photoUrl?: string,
    viewCount: number
  }>,
  demographics: {
    byFunction: Array<{ function: string; count: number; percentage: number }>,
    byIndustry: Array<{ industry: string; count: number; percentage: number }>,
    bySeniority: Array<{ level: string; count: number; percentage: number }>
  }
}

export default function PostInsightsPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const params = useParams() || {}
  const { showToast } = useToast()

  const postId = params.postId as string

  const [insights, setInsights] = useState<PostInsights | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedChart, setSelectedChart] = useState<'views' | 'demographics'>('views')

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchInsights()
  }, [session, router, postId])

  const fetchInsights = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/feed/posts/${postId}/insights`)
      if (!response.ok) throw new Error('Failed to fetch insights')
      const data = await response.json()
      setInsights(data)
    } catch (error) {
      console.error('Failed to fetch insights:', error)
      showToast('Failed to load insights', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading insights...</p>
        </div>
      </div>
    )
  }

  if (!insights) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">No insights available</p>
        </div>
      </div>
    )
  }

  const reactionTypes = Object.entries(insights.reactions.byType)
  const totalEngagements = insights.reactions.total + insights.comments + insights.shares

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/feed" className="text-blue-600 hover:text-blue-700 font-medium mb-4 inline-block">
            ← Back to Feed
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Post Analytics</h1>
          <p className="mt-2 text-gray-600 line-clamp-2">{insights.content}</p>
          <p className="text-sm text-gray-500 mt-1">
            Posted on {new Date(insights.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">Impressions</p>
              <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-3xl font-bold text-gray-900">{insights.impressions.toLocaleString()}</p>
            <p className="text-sm text-gray-600 mt-1">{insights.uniqueViewers.toLocaleString()} unique viewers</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">Engagement</p>
              <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
              </svg>
            </div>
            <p className="text-3xl font-bold text-gray-900">{totalEngagements.toLocaleString()}</p>
            <p className="text-sm text-gray-600 mt-1">{insights.engagementRate.toFixed(1)}% rate</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">Reach</p>
              <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
              </svg>
            </div>
            <p className="text-3xl font-bold text-gray-900">{insights.reach.toLocaleString()}</p>
            <p className="text-sm text-gray-600 mt-1">People reached</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-600">Clicks</p>
              <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
              </svg>
            </div>
            <p className="text-3xl font-bold text-gray-900">{insights.clicks.toLocaleString()}</p>
            <p className="text-sm text-gray-600 mt-1">Link clicks</p>
          </div>
        </div>

        {/* Reactions Breakdown */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Reactions</h2>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-4">,
            {reactionTypes.map(([type, count]) => (
              <div key={type} className="text-center">
                <div className="text-2xl mb-1">,
                  {type === 'like' && '👍'}, {type === 'celebrate' && '🎉'}, {type === 'support' && '💪'}, {type === 'love' && '❤️'}, {type === 'insightful' && '💡'}, {type === 'funny' && '😄'}
                </div>
                <p className="font-bold text-gray-900">{count}</p>
                <p className="text-xs text-gray-600 capitalize">{type}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="font-bold text-gray-900">{insights.comments}</p>
              <p className="text-sm text-gray-600">Comments</p>
            </div>
            <div>
              <p className="font-bold text-gray-900">{insights.shares}</p>
              <p className="text-sm text-gray-600">Shares</p>
            </div>
            <div>
              <p className="font-bold text-gray-900">{insights.saves}</p>
              <p className="text-sm text-gray-600">Saves</p>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">,
          {/* Views Over Time */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Views Over Time</h2>
            <div className="space-y-3">,
              {insights.viewsOverTime.map((item, idx) => {
                const maxViews = Math.max(...insights.viewsOverTime.map(v => v.views))
                const percentage = (item.views / maxViews) * 100
                return (
                  <div key={idx}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{new Date(item.date).toLocaleDateString()}</span>
                      <span className="font-medium text-gray-900">{item.views}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Top Viewers */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Viewers</h2>
            <div className="space-y-3">,
              {insights.topViewers.map((viewer) => (
                <Link
                  key={viewer.id}
                  href={`/profile/${viewer.id}`}
                  className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors"
                >,
                  {viewer.photoUrl ? (
                    <img
                      src={viewer.photoUrl}
                      alt={viewer.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 font-semibold">,
                      {viewer.name.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{viewer.name}</p>
                    <p className="text-xs text-gray-600 truncate">{viewer.headline}</p>
                  </div>
                  <span className="text-sm font-medium text-gray-600">{viewer.viewCount}x</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Demographics */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Viewer Demographics</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">,
            {/* By Function */}
            <div>
              <h3 className="font-medium text-gray-900 mb-3">By Function</h3>
              <div className="space-y-2">,
                {insights.demographics.byFunction.map((item, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{item.function}</span>
                      <span className="text-gray-600">{item.percentage.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* By Industry */}
            <div>
              <h3 className="font-medium text-gray-900 mb-3">By Industry</h3>
              <div className="space-y-2">,
                {insights.demographics.byIndustry.map((item, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{item.industry}</span>
                      <span className="text-gray-600">{item.percentage.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full"
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* By Seniority */}
            <div>
              <h3 className="font-medium text-gray-900 mb-3">By Seniority</h3>
              <div className="space-y-2">,
                {insights.demographics.bySeniority.map((item, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700">{item.level}</span>
                      <span className="text-gray-600">{item.percentage.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-orange-600 h-2 rounded-full"
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
