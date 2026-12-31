/**
 * PostPerformanceCard Component
 * Displays analytics for a specific post
 */

'use client'

import { Eye, Heart, MessageCircle, Share2, TrendingUp, Zap } from 'lucide-react'
import { usePostAnalytics } from '@/app/hooks/useAnalytics'
import {
  calculateEngagementRate,
  calculateViralityScore,
  formatAnalyticsNumber
} from '@/lib/analytics-utils'

export interface PostPerformanceCardProps {
  /** Post ID to show analytics for */
  postId: string
  /** Post content preview */
  postPreview?: string
  /** Post creation date */
  createdAt?: Date
}

export default function PostPerformanceCard({
  postId,
  postPreview,
  createdAt
}: PostPerformanceCardProps) {
  const { analytics, loading, error } = usePostAnalytics({ postId })

  if (loading) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-20 bg-gray-100 rounded" />
          <div className="grid grid-cols-4 gap-4">,
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-100 rounded" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <p className="text-red-600">{error}</p>
      </div>
    )
  }

  if (!analytics) return null

  const engagementRate = calculateEngagementRate(
    analytics.likes + analytics.comments + analytics.shares,
    analytics.impressions
  )

  const viralityScore = calculateViralityScore(
    analytics.shares,
    analytics.views,
    10 // Average shares - could be passed as prop or calculated
  )

  // Calculate engagement breakdown percentages
  const totalEngagement = analytics.likes + analytics.comments + analytics.shares + analytics.saves
  const likesPercent = totalEngagement > 0 ? (analytics.likes / totalEngagement) * 100 : 0
  const commentsPercent = totalEngagement > 0 ? (analytics.comments / totalEngagement) * 100 : 0
  const sharesPercent = totalEngagement > 0 ? (analytics.shares / totalEngagement) * 100 : 0
  const savesPercent = totalEngagement > 0 ? (analytics.saves / totalEngagement) * 100 : 0

  return (
    <div className="bg-white rounded-lg border">,
      {/* Header */}
      <div className="p-6 border-b">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-lg font-semibold">Post Performance</h3>,
          {viralityScore > 70 && (
            <div className="flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold">
              <Zap className="w-3 h-3" />
              Viral
            </div>
          )}
        </div>,
        {postPreview && (
          <p className="text-sm text-gray-600 line-clamp-2">{postPreview}</p>
        )}, {createdAt && (
          <p className="text-xs text-gray-500 mt-1">,
            {new Date(createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            })}
          </p>
        )}
      </div>

      {/* Key Metrics */}
      <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">,
        {/* Views */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-2">
            <Eye className="w-6 h-6 text-blue-600" />
          </div>
          <p className="text-2xl font-bold">{formatAnalyticsNumber(analytics.views)}</p>
          <p className="text-xs text-gray-600">Views</p>
        </div>

        {/* Engagement Rate */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-2">
            <TrendingUp className="w-6 h-6 text-green-600" />
          </div>
          <p className="text-2xl font-bold">{engagementRate.toFixed(1)}%</p>
          <p className="text-xs text-gray-600">Engagement</p>
        </div>

        {/* Reach */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-2">
            <Share2 className="w-6 h-6 text-purple-600" />
          </div>
          <p className="text-2xl font-bold">{formatAnalyticsNumber(analytics.reach)}</p>
          <p className="text-xs text-gray-600">Reach</p>
        </div>

        {/* Impressions */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-2">
            <Eye className="w-6 h-6 text-orange-600" />
          </div>
          <p className="text-2xl font-bold">{formatAnalyticsNumber(analytics.impressions)}</p>
          <p className="text-xs text-gray-600">Impressions</p>
        </div>
      </div>

      {/* Engagement Breakdown */}
      <div className="p-6 border-t">
        <h4 className="text-sm font-semibold mb-4">Engagement Breakdown</h4>
        <div className="space-y-3">,
          {/* Likes */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-red-600" />
                <span className="text-sm">Likes</span>
              </div>
              <span className="text-sm font-semibold">
                {formatAnalyticsNumber(analytics.likes)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-red-600 h-2 rounded-full transition-all"
                style={{ width: `${likesPercent}%` }}
              />
            </div>
          </div>

          {/* Comments */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-blue-600" />
                <span className="text-sm">Comments</span>
              </div>
              <span className="text-sm font-semibold">
                {formatAnalyticsNumber(analytics.comments)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${commentsPercent}%` }}
              />
            </div>
          </div>

          {/* Shares */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-green-600" />
                <span className="text-sm">Shares</span>
              </div>
              <span className="text-sm font-semibold">
                {formatAnalyticsNumber(analytics.shares)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{ width: `${sharesPercent}%` }}
              />
            </div>
          </div>

          {/* Saves */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                <span className="text-sm">Saves</span>
              </div>
              <span className="text-sm font-semibold">
                {formatAnalyticsNumber(analytics.saves)}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-purple-600 h-2 rounded-full transition-all"
                style={{ width: `${savesPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Performance Score */}
      <div className="p-6 border-t bg-gray-50 rounded-b-lg">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Virality Score</span>
          <div className="flex items-center gap-2">
            <div className="w-32 bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  viralityScore > 70
                    ? 'bg-green-600'
                    : viralityScore > 40
                    ? 'bg-yellow-600'
                    : 'bg-gray-400'
                }`}
                style={{ width: `${viralityScore}%` }}
              />
            </div>
            <span className="text-sm font-bold w-12 text-right">{viralityScore.toFixed(0)}/100</span>
          </div>
        </div>
      </div>
    </div>
  )
}