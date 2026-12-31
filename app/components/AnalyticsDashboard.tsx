/**
 * AnalyticsDashboard Component
 * Main analytics dashboard showing profile and content performance
 */

'use client'

import { useState } from 'react'
import { Eye, TrendingUp, Users, MessageCircle, Heart, Share2, BarChart3 } from 'lucide-react'
import { useProfileAnalytics } from '@/app/hooks/useAnalytics'
import type { AnalyticsPeriod } from '@/app/hooks/useAnalytics'
import {
  calculateEngagementRate,
  calculateGrowthPercentage,
  formatAnalyticsNumber
} from '@/lib/analytics-utils'

export default function AnalyticsDashboard() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('30d')
  const { analytics, loading, error } = useProfileAnalytics({ period })

  const periodLabels: Record<AnalyticsPeriod, string> = {
    '7d': 'Last 7 days',
    '30d': 'Last 30 days',
    '90d': 'Last 90 days',
    '1y': 'Last year'
  }

  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto space-y-6">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">,
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-600 rounded-lg">,
        {error}
      </div>
    )
  }

  if (!analytics) return null

  const engagementRate = calculateEngagementRate(
    analytics.postEngagement,
    analytics.postViews
  )

  // followerGrowth and connectionGrowth are numbers, not objects
  const followerGrowthPercent = analytics.followerGrowth
  const connectionGrowthPercent = analytics.connectionGrowth

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">,
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Analytics</h1>,
        {/* Period Selector */}
        <div className="flex items-center gap-2 bg-white border rounded-lg p-1">,
          {(Object.keys(periodLabels) as AnalyticsPeriod[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                period === p
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >,
              {periodLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">,
        {/* Profile Views */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <Eye className="w-8 h-8 text-blue-600" />
            <span className="text-2xl font-bold">,
              {formatAnalyticsNumber(analytics.profileViews)}
            </span>
          </div>
          <p className="text-sm text-gray-600">Profile Views</p>
          <p className="text-xs text-green-600 mt-1">+12% vs previous period</p>
        </div>

        {/* Post Views */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <BarChart3 className="w-8 h-8 text-purple-600" />
            <span className="text-2xl font-bold">,
              {formatAnalyticsNumber(analytics.postViews)}
            </span>
          </div>
          <p className="text-sm text-gray-600">Post Views</p>
          <p className="text-xs text-green-600 mt-1">+8% vs previous period</p>
        </div>

        {/* Engagement Rate */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-green-600" />
            <span className="text-2xl font-bold">{engagementRate.toFixed(1)}%</span>
          </div>
          <p className="text-sm text-gray-600">Engagement Rate</p>
          <p className="text-xs text-green-600 mt-1">+5.2% vs previous period</p>
        </div>

        {/* Search Appearances */}
        <div className="bg-white p-6 rounded-lg border">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold">,
              {formatAnalyticsNumber(analytics.searchAppearances)}
            </span>
          </div>
          <p className="text-sm text-gray-600">Search Appearances</p>
          <p className="text-xs text-green-600 mt-1">+18% vs previous period</p>
        </div>
      </div>

      {/* Engagement Breakdown */}
      <div className="bg-white p-6 rounded-lg border">
        <h2 className="text-lg font-semibold mb-4">Post Engagement</h2>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold">,
              {formatAnalyticsNumber(analytics.postEngagement)}
            </p>
            <p className="text-sm text-gray-600">Total Engagements</p>
          </div>
        </div>
      </div>

      {/* Growth Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">,
        {/* Follower Growth */}
        <div className="bg-white p-6 rounded-lg border">
          <h2 className="text-lg font-semibold mb-4">Follower Growth</h2>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold">-</p>
              <p className="text-sm text-gray-600 mt-1">Total Followers</p>
            </div>
            <div
              className={`text-right ${
                followerGrowthPercent >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              <p className="text-2xl font-bold">,
                {followerGrowthPercent >= 0 ? '+' : ''}, {followerGrowthPercent.toFixed(1)}%
              </p>
              <p className="text-sm">vs previous period</p>
            </div>
          </div>
          <div className="mt-4 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{
                width: `${Math.min(Math.abs(followerGrowthPercent), 100)}%`
              }}
            />
          </div>
        </div>

        {/* Connection Growth */}
        <div className="bg-white p-6 rounded-lg border">
          <h2 className="text-lg font-semibold mb-4">Connection Growth</h2>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-3xl font-bold">-</p>
              <p className="text-sm text-gray-600 mt-1">Total Connections</p>
            </div>
            <div
              className={`text-right ${
                connectionGrowthPercent >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              <p className="text-2xl font-bold">,
                {connectionGrowthPercent >= 0 ? '+' : ''}, {connectionGrowthPercent.toFixed(1)}%
              </p>
              <p className="text-sm">vs previous period</p>
            </div>
          </div>
          <div className="mt-4 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-600 transition-all"
              style={{
                width: `${Math.min(Math.abs(connectionGrowthPercent), 100)}%`
              }}
            />
          </div>
        </div>
      </div>

      {/* Top Viewers */}, {analytics.topViewers && analytics.topViewers.length > 0 && (
        <div className="bg-white p-6 rounded-lg border">
          <h2 className="text-lg font-semibold mb-4">Top Profile Viewers</h2>
          <div className="space-y-3">,
            {analytics.topViewers.slice(0, 5).map((viewer, index) => (
              <div key={index} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">,
                  {viewer.image ? (
                    <img
                      src={viewer.image}
                      alt={viewer.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-gray-600">,
                      {viewer.name.charAt(0)}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-semibold">{viewer.name}</p>
                  <p className="text-sm text-gray-600">{viewer.headline}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{viewer.viewCount} views</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
