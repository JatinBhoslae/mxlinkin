'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'

interface ProfileAnalytics {
  id: string,
  totalViews: number,
  totalSearchAppearances: number,
  viewsThisMonth: number,
  searchAppearancesThisMonth: number,
  viewsThisWeek: number,
  searchAppearancesThisWeek: number,
  topSearchKeywords: Array<{ keyword: string; count: number }>,
  viewsBy: Array<{ date: string; views: number }>,
  visitorsByFunction: Array<{ function: string; count: number }>,
  visitorsByIndustry: Array<{ industry: string; count: number }>,
  connectionRequestConversionRate: number,
  profileCompleteness: number,
  recommendedImprovements: Array<{
    id: string,
    title: string,
    description: string,
    impact: 'high' | 'medium' | 'low'
  }>
}

interface ChartDataPoint {
  label: string,
  value: number
}

export function ProfileAnalyticsClient() {
  const { data: session } = useSession()
  const router = useRouter()
  const { showToast } = useToast()

  const [analytics, setAnalytics] = useState<ProfileAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'all'>('month')
  const [selectedChart, setSelectedChart] = useState<'views' | 'keywords' | 'function' | 'industry'>('views')

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    fetchAnalytics()
  }, [session, router])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/profile/analytics')
      if (!response.ok) throw new Error('Failed to fetch analytics')
      const data = await response.json()
      setAnalytics(data)
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
      showToast('Failed to load analytics', 'error')
    } finally {
      setLoading(false)
    }
  }

  const getMetricChange = (current: number, previous: number) => {
    if (previous === 0) return { value: 0, isPositive: current > 0 }
    const change = ((current - previous) / previous) * 100
    return { value: Math.abs(change), isPositive: change >= 0 }
  }

  const renderChart = () => {
    if (!analytics) return null

    switch (selectedChart) {
      case 'views':
        return (
          <div className="space-y-4">
            {analytics.viewsBy.map((item, idx) => {
              const maxViews = Math.max(...analytics.viewsBy.map(v => v.views))
              const percentage = (item.views / maxViews) * 100
              return (
                <div key={idx}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{item.date}</span>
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
        )

      case 'keywords':
        return (
          <div className="space-y-3">
            {analytics.topSearchKeywords.map((item, idx) => {
              const maxCount = Math.max(...analytics.topSearchKeywords.map(k => k.count))
              const percentage = (item.count / maxCount) * 100
              return (
                <div key={idx} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700 font-medium">{item.keyword}</span>
                      <span className="text-gray-600">{item.count}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )

      case 'function':
        return (
          <div className="space-y-3">
            {analytics.visitorsByFunction.map((item, idx) => {
              const maxCount = Math.max(...analytics.visitorsByFunction.map(f => f.count))
              const percentage = (item.count / maxCount) * 100
              return (
                <div key={idx} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700 font-medium">{item.function}</span>
                      <span className="text-gray-600">{item.count}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )

      case 'industry':
        return (
          <div className="space-y-3">
            {analytics.visitorsByIndustry.map((item, idx) => {
              const maxCount = Math.max(...analytics.visitorsByIndustry.map(i => i.count))
              const percentage = (item.count / maxCount) * 100
              return (
                <div key={idx} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-700 font-medium">{item.industry}</span>
                      <span className="text-gray-600">{item.count}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-orange-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )

      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading your analytics...</p>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="text-center">
        <p className="text-gray-600">No analytics data available</p>
      </div>
    )
  }

  return (
    <>
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Profile Analytics</h1>
            <p className="mt-1 text-gray-600">Understand how people find and view your profile</p>
          </div>
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors font-semibold text-sm"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Total Views */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Profile Views</p>
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
              <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="text-3xl font-bold text-gray-900">{analytics.totalViews}</p>
          <p className="text-sm text-gray-600 mt-2">
            {analytics.viewsThisMonth} this month
          </p>
        </div>

        {/* Search Appearances */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Search Appearances</p>
            <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="text-3xl font-bold text-gray-900">{analytics.totalSearchAppearances}</p>
          <p className="text-sm text-gray-600 mt-2">
            {analytics.searchAppearancesThisMonth} this month
          </p>
        </div>

        {/* Profile Completeness */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Profile Complete</p>
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="text-3xl font-bold text-gray-900">{analytics.profileCompleteness}%</p>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${analytics.profileCompleteness}%` }}
            ></div>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-600">Connection Rate</p>
            <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v4h8v-4zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
            </svg>
          </div>
          <p className="text-3xl font-bold text-gray-900">{(analytics.connectionRequestConversionRate * 100).toFixed(1)}%</p>
          <p className="text-sm text-gray-600 mt-2">Views to connections</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 p-6">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Detailed Analytics</h2>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedChart('views')}
                className={`px-4 py-2 rounded-full font-semibold text-sm transition-colors ${
                  selectedChart === 'views'
                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Views Timeline
              </button>
              <button
                onClick={() => setSelectedChart('keywords')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedChart === 'keywords'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Search Keywords
              </button>
              <button
                onClick={() => setSelectedChart('function')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedChart === 'function'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                By Function
              </button>
              <button
                onClick={() => setSelectedChart('industry')}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  selectedChart === 'industry'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                By Industry
              </button>
            </div>
          </div>
          {renderChart()}
        </div>

        {/* Quick Stats */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h2>
          <div className="space-y-4">
            <div className="border-b border-gray-200 pb-4">
              <p className="text-sm text-gray-600 mb-2">This Week</p>
              <p className="text-2xl font-bold text-gray-900">{analytics.viewsThisWeek}</p>
            </div>
            <div className="border-b border-gray-200 pb-4">
              <p className="text-sm text-gray-600 mb-2">Top Search Keyword</p>
              {analytics.topSearchKeywords.length > 0 && (
                <p className="text-lg font-semibold text-gray-900">
                  {analytics.topSearchKeywords[0].keyword}
                </p>
              )}
            </div>
            <div className="border-b border-gray-200 pb-4">
              <p className="text-sm text-gray-600 mb-2">Top Visitor Function</p>
              {analytics.visitorsByFunction.length > 0 && (
                <p className="text-lg font-semibold text-gray-900">
                  {analytics.visitorsByFunction[0].function}
                </p>
              )}
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">Top Visitor Industry</p>
              {analytics.visitorsByIndustry.length > 0 && (
                <p className="text-lg font-semibold text-gray-900">
                  {analytics.visitorsByIndustry[0].industry}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {analytics.recommendedImprovements.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Recommendations to Boost Visibility</h2>
          <div className="space-y-3">
            {analytics.recommendedImprovements.map((rec) => (
              <div key={rec.id} className={`p-4 rounded-lg border ${
                rec.impact === 'high' ? 'bg-red-50 border-red-200' :
                rec.impact === 'medium' ? 'bg-yellow-50 border-yellow-200' :
                'bg-blue-50 border-blue-200'
              }`}>
                <div className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    rec.impact === 'high' ? 'bg-red-600' :
                    rec.impact === 'medium' ? 'bg-yellow-600' :
                    'bg-blue-600'
                  }`}></div>
                  <div className="flex-1">
                    <p className={`font-medium ${
                      rec.impact === 'high' ? 'text-red-900' :
                      rec.impact === 'medium' ? 'text-yellow-900' :
                      'text-blue-900'
                    }`}>
                      {rec.title}
                    </p>
                    <p className={`text-sm mt-1 ${
                      rec.impact === 'high' ? 'text-red-800' :
                      rec.impact === 'medium' ? 'text-yellow-800' :
                      'text-blue-800'
                    }`}>
                      {rec.description}
                    </p>
                    <span className={`inline-block mt-2 px-2 py-1 text-xs font-medium rounded ${
                      rec.impact === 'high' ? 'bg-red-100 text-red-700' :
                      rec.impact === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {rec.impact} impact
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
