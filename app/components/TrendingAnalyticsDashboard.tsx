'use client'

import React, { useState, useMemo } from 'react'
import {
  TrendingUp,
  Flame,
  AlertCircle,
  Users,
  Hash,
  Activity,
  Zap,
  Award
} from 'lucide-react'
import {
  useTrendingMetrics,
  useHashtagTrending,
  useInfluencerTrending,
  useTrendingPredictions,
  useTrendingAlerts,
  useTrendingAnalytics
} from '@/app/hooks/useTrending'
import { getInfluencerTierDisplay, calculateHashtagGrowth } from '@/lib/trending-utils'

/**
 * Main Trending Analytics Dashboard
 */
export default function TrendingAnalyticsDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'hashtags' | 'influencers' | 'predictions'>(
    'overview'
  )
  const [timeframe, setTimeframe] = useState<'1H' | '24H' | '7D' | '30D'>('24H')

  return (
    <div className='min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-slate-100'>
      {/* Header */}
      <header className='sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm'>
        <div className='max-w-7xl mx-auto px-4 md:px-8 py-4'>
          <div className='flex items-center justify-between mb-4'>
            <div>
              <h1 className='text-2xl font-bold text-gray-900 flex items-center gap-2'>
                <Flame className='w-6 h-6 text-orange-500' />
                Trending Analytics
              </h1>
              <p className='text-sm text-gray-600'>Real-time trending analysis & influencer insights</p>
            </div>
          </div>

          {/* Timeframe Selector */}
          <div className='flex gap-2'>
            {(['1H', '24H', '7D', '30D'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-all ${
                  timeframe === tf
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className='border-t border-gray-200 px-4 md:px-8'>
          <div className='max-w-7xl mx-auto flex gap-8 overflow-x-auto'>
            {(['overview', 'hashtags', 'influencers', 'predictions'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-all ${
                  activeTab === tab
                    ? 'border-orange-600 text-orange-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Content Area */}
      <main className='max-w-7xl mx-auto px-4 md:px-8 py-8'>
        {activeTab === 'overview' && <OverviewTab timeframe={timeframe} />}
        {activeTab === 'hashtags' && <HashtagsTab />}
        {activeTab === 'influencers' && <InfluencersTab />}
        {activeTab === 'predictions' && <PredictionsTab />}
      </main>
    </div>
  )
}

/**
 * Overview Tab with trends and alerts
 */
function OverviewTab({ timeframe }: { timeframe: '1H' | '24H' | '7D' | '30D' }) {
  const { trends, loading: trendsLoading } = useTrendingMetrics(timeframe)
  const { alerts, unreadCount } = useTrendingAlerts()
  const { report } = useTrendingAnalytics()

  const topTrends = useMemo(() => trends.slice(0, 10), [trends])
  const viralTrends = useMemo(() => trends.filter((t) => t.trendStrength === 'VIRAL'), [trends])

  return (
    <div className='space-y-6'>
      {/* Alerts Section */}
      {unreadCount > 0 && (
        <AlertsSection alerts={alerts.slice(0, 3)} unreadCount={unreadCount} />
      )}
      {/* Key Metrics */}
      {report && <MetricsGrid report={report} />}
      {/* Viral Trends */}
      {viralTrends.length > 0 && (
        <div className='bg-white rounded-lg border border-red-200 p-6'>
          <h3 className='text-lg font-bold text-gray-900 mb-4 flex items-center gap-2'>
            <Flame className='w-5 h-5 text-red-600' />
            🔥 VIRAL TRENDS
          </h3>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            {viralTrends.slice(0, 4).map((trend) => (
              <ViralTrendCard key={trend.id} trend={trend} />
            ))}
          </div>
        </div>
      )}
      {/* Top Trending */}
      <div className='bg-white rounded-lg border border-gray-200 overflow-hidden'>
        <div className='p-6 border-b border-gray-200'>
          <h3 className='text-lg font-bold text-gray-900 flex items-center gap-2'>
            <TrendingUp className='w-5 h-5 text-blue-600' />
            Top Trending {timeframe}
          </h3>
        </div>
        {trendsLoading ? (
          <div className='p-6 text-center text-gray-600'>Loading trends...</div>
        ) : (
          <div className='divide-y divide-gray-200'>
            {topTrends.map((trend, idx) => (
              <TrendRow key={trend.id} trend={trend} rank={idx + 1} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Alerts Section Component
 */
function AlertsSection({ alerts, unreadCount }: { alerts: Array<{id: string; message: string}>; unreadCount: number }) {
  return (
    <div className='bg-red-50 border border-red-200 rounded-lg p-4'>
      <div className='flex items-start gap-3'>
        <AlertCircle className='w-5 h-5 text-red-600 flex-shrink-0 mt-0.5' />
        <div className='flex-1 min-w-0'>
          <p className='font-semibold text-red-900'>
            {unreadCount} Trending Alert{unreadCount !== 1 ? 's' : ''}
          </p>
          <p className='text-sm text-red-700 mt-1'>
            {alerts.length > 0 ? alerts[0].message : 'Check your alerts for trending topics'}
          </p>
        </div>
      </div>
    </div>
  )
}

/**
 * Metrics Grid Component
 */
function MetricsGrid({ report }: { report: { metrics?: { totalPosts: number; averageEngagementRate: number; uniqueCreators: number }; sentiment?: { overall: string } } }) {
  const metrics = [
    {
      label: 'Total Posts',
      value: report.metrics?.totalPosts || 0,
      icon: Activity,
      color: 'blue'
    },
    {
      label: 'Avg Engagement',
      value: `${Math.round(report.metrics?.averageEngagementRate || 0)}%`,
      icon: Zap,
      color: 'orange'
    },
    { label: 'Unique Creators', value: report.metrics?.uniqueCreators || 0, icon: Users, color: 'purple' },
    { label: 'Sentiment', value: report.sentiment?.overall || 'N/A', icon: Award, color: 'green' }
  ]

  return (
    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
      {metrics.map((metric, idx) => {
        const Icon = metric.icon
        const colors: Record<string, string> = {
          blue: 'bg-blue-100 text-blue-700',
          orange: 'bg-orange-100 text-orange-700',
          purple: 'bg-purple-100 text-purple-700',
          green: 'bg-green-100 text-green-700'
        }

        return (
          <div key={idx} className='bg-white rounded-lg border border-gray-200 p-4'>
            <div className='flex items-center gap-3'>
              <div className={`p-3 rounded-lg ${colors[metric.color]}`}>
                <Icon className='w-5 h-5' />
              </div>
              <div>
                <p className='text-xs text-gray-600'>{metric.label}</p>
                <p className='text-2xl font-bold text-gray-900'>{metric.value}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Viral Trend Card Component
 */
function ViralTrendCard({ trend }: { trend: { displayName: string; currentRank: number; virality: number; velocity: number } }) {
  return (
    <div className='bg-red-50 border border-red-200 rounded-lg p-4'>
      <div className='flex items-start justify-between mb-3'>
        <div>
          <p className='font-bold text-gray-900'>{trend.displayName}</p>
          <p className='text-sm text-gray-600'>#{trend.currentRank}</p>
        </div>
        <span className='text-2xl'>🔥</span>
      </div>

      <div className='grid grid-cols-2 gap-2 mb-3 p-2 bg-white rounded'>
        <div>
          <p className='text-xs text-gray-600'>Virality</p>
          <p className='font-semibold text-red-600'>{Math.round(trend.virality)}%</p>
        </div>
        <div>
          <p className='text-xs text-gray-600'>Posts/Hour</p>
          <p className='font-semibold text-gray-900'>{Math.round(trend.velocity)}</p>
        </div>
      </div>

      <button className='w-full py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-all'>
        Monitor
      </button>
    </div>
  )
}

/**
 * Trend Row Component
 */
function TrendRow({ trend, rank }: { trend: {displayName: string; type: string; momentum: number; postsLastDay: number; engagementScore: number; virality: number; trendStrength: string}; rank: number }) {
  return (
    <div className='p-4 hover:bg-gray-50 transition-all'>
      <div className='flex items-start justify-between'>
        <div className='flex-1'>
          <div className='flex items-center gap-3 mb-2'>
            <span className='text-2xl font-bold text-gray-400 w-8'>{rank}</span>
            <div>
              <p className='font-semibold text-gray-900'>{trend.displayName}</p>
              <p className='text-sm text-gray-600'>{trend.type}</p>
            </div>
          </div>

          <div className='flex gap-4 mt-2 flex-wrap'>
            <div className='text-xs'>
              <p className='text-gray-600'>Momentum</p>
              <p className={`font-semibold ${trend.momentum > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {trend.momentum > 0 ? '📈' : '📉'} {trend.momentum > 0 ? '+' : ''}{Math.round(trend.momentum)}
              </p>
            </div>
            <div className='text-xs'>
              <p className='text-gray-600'>Posts (24h)</p>
              <p className='font-semibold text-gray-900'>{trend.postsLastDay.toLocaleString()}</p>
            </div>
            <div className='text-xs'>
              <p className='text-gray-600'>Engagement</p>
              <p className='font-semibold text-gray-900'>{Math.round(trend.engagementScore)}</p>
            </div>
            <div className='text-xs'>
              <p className='text-gray-600'>Virality</p>
              <p className='font-semibold text-orange-600'>{Math.round(trend.virality)}%</p>
            </div>
          </div>
        </div>

        <div className='text-right'>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
            trend.trendStrength === 'VIRAL'
              ? 'bg-red-100 text-red-700'
              : trend.trendStrength === 'STRONG'
                ? 'bg-orange-100 text-orange-700'
                : 'bg-blue-100 text-blue-700'
          }`}>
            {trend.trendStrength}
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * Hashtags Tab
 */
function HashtagsTab() {
  const { hashtags, selectedHashtag, loading } = useHashtagTrending()

  return (
    <div className='grid grid-cols-1 lg:grid-cols-4 gap-6'>
      {/* Hashtag List */}
      <div className='lg:col-span-3 bg-white rounded-lg border border-gray-200 overflow-hidden'>
        <div className='p-6 border-b border-gray-200'>
          <h3 className='text-lg font-bold text-gray-900 flex items-center gap-2'>
            <Hash className='w-5 h-5 text-blue-600' />
            Trending Hashtags
          </h3>
        </div>

        {loading ? (
          <div className='p-6 text-center text-gray-600'>Loading hashtags...</div>
        ) : (
          <div className='divide-y divide-gray-200'>
            {hashtags.map((hashtag: {id: string; hashtag: string; uniqueUsers: number; postsLastDay: number; postsLastWeek: number; sentiment: string; trendStrength: string}, idx) => (
              <div key={hashtag.id} className='p-4 hover:bg-gray-50 transition-all cursor-pointer'>
                <div className='flex items-start justify-between mb-2'>
                  <div className='flex-1'>
                    <p className='font-bold text-gray-900'>#{hashtag.hashtag}</p>
                    <p className='text-sm text-gray-600'>{hashtag.uniqueUsers.toLocaleString()} users • {hashtag.postsLastDay} posts (24h)</p>
                  </div>
                  <span className='font-semibold text-orange-600'>#{idx + 1}</span>
                </div>

                <div className='flex gap-4 text-xs mt-3'>
                  <div>
                    <p className='text-gray-600'>Growth</p>
                    <p className={`font-semibold ${calculateHashtagGrowth(hashtag.postsLastDay, hashtag.postsLastWeek) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {calculateHashtagGrowth(hashtag.postsLastDay, hashtag.postsLastWeek) > 0 ? '+' : ''}{calculateHashtagGrowth(hashtag.postsLastDay, hashtag.postsLastWeek)}%
                    </p>
                  </div>
                  <div>
                    <p className='text-gray-600'>Sentiment</p>
                    <p className={`font-semibold ${
                      hashtag.sentiment === 'POSITIVE'
                        ? 'text-green-600'
                        : hashtag.sentiment === 'NEGATIVE'
                          ? 'text-red-600'
                          : 'text-gray-600'
                    }`}>
                      {hashtag.sentiment}
                    </p>
                  </div>
                  <div>
                    <p className='text-gray-600'>Strength</p>
                    <p className='font-semibold text-gray-900'>{hashtag.trendStrength}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hashtag Details */}
      {selectedHashtag && (
        <div className='bg-white rounded-lg border border-gray-200 p-6 sticky top-[200px] h-fit'>
          <h4 className='font-bold text-gray-900 mb-4'>#{selectedHashtag.hashtag}</h4>
          <div className='space-y-3'>
            <div>
              <p className='text-xs text-gray-600'>Total Posts</p>
              <p className='text-2xl font-bold text-gray-900'>{(selectedHashtag.totalPosts || 0).toLocaleString()}</p>
            </div>
            <div>
              <p className='text-xs text-gray-600'>Unique Influencers</p>
              <p className='text-xl font-bold text-gray-900'>{selectedHashtag.uniqueInfluencers || 0}</p>
            </div>
            <button className='w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700'>
              Track Hashtag
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Influencers Tab
 */
function InfluencersTab() {
  const { influencers, loading } = useInfluencerTrending()

  return (
    <div className='space-y-6'>
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
        {loading ? (
          <p className='text-gray-600'>Loading influencers...</p>
        ) : (
          influencers.map((influencer: {influencerId: string; influencer: {name: string; headline: string; tier: 'MEGA' | 'MACRO' | 'MID' | 'MICRO' | 'NANO'; followerCount: number; engagementRate: number}; recentPosts: number; trendScore: number}) => {
            const tierDisplay = getInfluencerTierDisplay(influencer.influencer.tier)

            return (
              <div key={influencer.influencerId} className='bg-white rounded-lg border border-gray-200 p-6 hover:border-blue-300 transition-all'>
                <div className='flex items-start gap-3 mb-4'>
                  <div className='w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full' />
                  <div className='flex-1'>
                    <p className='font-bold text-gray-900'>{influencer.influencer.name}</p>
                    <p className='text-xs text-gray-600'>{influencer.influencer.headline}</p>
                    <div className={`inline-block ${tierDisplay.color} px-2 py-1 rounded text-xs font-semibold mt-1`}>
                      {tierDisplay.icon} {tierDisplay.label}
                    </div>
                  </div>
                </div>

                <div className='grid grid-cols-2 gap-3 mb-4 text-xs'>
                  <div>
                    <p className='text-gray-600'>Followers</p>
                    <p className='font-semibold text-gray-900'>{(influencer.influencer.followerCount / 1000).toFixed(1)}K</p>
                  </div>
                  <div>
                    <p className='text-gray-600'>Engagement</p>
                    <p className='font-semibold text-gray-900'>{(influencer.influencer.engagementRate * 100).toFixed(2)}%</p>
                  </div>
                  <div>
                    <p className='text-gray-600'>Recent Posts</p>
                    <p className='font-semibold text-gray-900'>{influencer.recentPosts}</p>
                  </div>
                  <div>
                    <p className='text-gray-600'>Trend Score</p>
                    <p className='font-semibold text-orange-600'>{Math.round(influencer.trendScore)}</p>
                  </div>
                </div>

                <button className='w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-all'>
                  Follow
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

/**
 * Predictions Tab
 */
function PredictionsTab() {
  const { predictions, loading } = useTrendingPredictions()

  return (
    <div className='space-y-4'>
      {loading ? (
        <p className='text-gray-600'>Loading predictions...</p>
      ) : (
        predictions.map((prediction: {id: string; itemName: string; itemType: string; predictedTrend: string; confidence: number; estimatedPeakRank: number; estimatedEngagement: number; factors: Array<{factor: string; impact: number}>}) => (
          <div key={prediction.id} className='bg-white rounded-lg border border-gray-200 p-6'>
            <div className='flex items-start justify-between mb-4'>
              <div>
                <p className='font-bold text-gray-900'>{prediction.itemName}</p>
                <p className='text-sm text-gray-600'>{prediction.itemType}</p>
              </div>
              <div className='text-right'>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  prediction.predictedTrend === 'RISE'
                    ? 'bg-green-100 text-green-700'
                    : prediction.predictedTrend === 'PEAK'
                      ? 'bg-orange-100 text-orange-700'
                      : prediction.predictedTrend === 'DECLINE'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-gray-100 text-gray-700'
                }`}>
                  {prediction.predictedTrend}
                </span>
              </div>
            </div>

            <div className='grid grid-cols-3 gap-4 mb-4'>
              <div>
                <p className='text-xs text-gray-600'>Confidence</p>
                <div className='w-full bg-gray-200 rounded-full h-2 mt-1'>
                  <div
                    className='bg-blue-600 h-2 rounded-full'
                    style={{ width: `${prediction.confidence}%` }}
                  />
                </div>
                <p className='text-sm font-semibold text-gray-900 mt-1'>{prediction.confidence}%</p>
              </div>
              <div>
                <p className='text-xs text-gray-600'>Est. Peak Rank</p>
                <p className='text-2xl font-bold text-gray-900 mt-1'>#{prediction.estimatedPeakRank}</p>
              </div>
              <div>
                <p className='text-xs text-gray-600'>Est. Engagement</p>
                <p className='text-2xl font-bold text-gray-900 mt-1'>{Math.round(prediction.estimatedEngagement)}</p>
              </div>
            </div>

            <div className='p-3 bg-blue-50 rounded-lg'>
              <p className='text-xs font-semibold text-blue-900 mb-2'>Contributing Factors:</p>
              <div className='space-y-1'>
                {prediction.factors.slice(0, 3).map((factor, idx) => (
                  <div key={idx} className='flex items-center gap-2 text-xs text-blue-700'>
                    <span>{factor.impact > 0 ? '📈' : '📉'}</span>
                    <span>{factor.factor}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
