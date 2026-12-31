'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { 
  ArrowLeft, 
  Eye, 
  ThumbsUp, 
  MessageSquare, 
  Share2, 
  TrendingUp,
  Users,
  Clock,
  Target,
  BarChart3,
  Calendar,
  Download,
  ExternalLink
} from 'lucide-react'

interface PostAnalytics {
  postId: string,
  content: string,
  publishedDate: string,
  totalImpressions: number,
  uniqueViews: number,
  reactions: number,
  comments: number,
  shares: number,
  clicks: number,
  engagementRate: number,
  viewsByDay: { date: string; views: number }[],
  demographics: {
    industries: { name: string; percentage: number }[],
    seniority: { level: string; percentage: number }[],
    locations: { city: string; percentage: number }[]
  },
  topReactions: { type: string; count: number }[]
}

export default function PostAnalyticsPage() {
  const router = useRouter()
  const params = useParams()
  const postId = params?.postId as string || ''
  const [analytics, setAnalytics] = useState<PostAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('30d')

  useEffect(() => {
    fetchAnalytics()
  }, [postId, timeRange])

  const fetchAnalytics = async () => {
    setLoading(true)
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setAnalytics({
      postId,
      content: 'Excited to share that our team just launched a new AI-powered feature that helps developers write better code faster! 🚀\n\nAfter months of research and development, we\'ve built something truly special. Check out the demo in the comments below.\n\n#AI #MachineLearning #SoftwareEngineering #Innovation',
      publishedDate: '2026-01-24T10:30:00Z',
      totalImpressions: 45680,
      uniqueViews: 23450,
      reactions: 1234,
      comments: 187,
      shares: 92,
      clicks: 456,
      engagementRate: 5.8,
      viewsByDay: [
        { date: '2026-01-24', views: 8420 },
        { date: '2026-01-25', views: 6830 },
        { date: '2026-01-26', views: 4560 },
        { date: '2026-01-27', views: 2340 },
        { date: '2026-01-28', views: 890 },
        { date: '2026-01-29', views: 320 },
        { date: '2026-01-30', views: 90 }
      ],
      demographics: {
        industries: [
          { name: 'Information Technology', percentage: 42 },
          { name: 'Software Development', percentage: 28 },
          { name: 'Financial Services', percentage: 12 },
          { name: 'Consulting', percentage: 8 },
          { name: 'Other', percentage: 10 }
        ],
        seniority: [
          { level: 'Entry Level', percentage: 15 },
          { level: 'Mid-Senior', percentage: 45 },
          { level: 'Senior', percentage: 25 },
          { level: 'Manager', percentage: 10 },
          { level: 'Director+', percentage: 5 }
        ],
        locations: [
          { city: 'San Francisco, CA', percentage: 35 },
          { city: 'New York, NY', percentage: 22 },
          { city: 'Seattle, WA', percentage: 18 },
          { city: 'Austin, TX', percentage: 12 },
          { city: 'Other', percentage: 13 }
        ]
      },
      topReactions: [
        { type: 'Like', count: 823 },
        { type: 'Love', count: 245 },
        { type: 'Insightful', count: 98 },
        { type: 'Celebrate', count: 68 }
      ]
    })

    setLoading(false)
  }

  const maxViews = analytics ? Math.max(...analytics.viewsByDay.map(d => d.views)) : 0

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="grid md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-32 bg-gray-300 rounded"></div>
                ))}
              </div>
            </div>
          ) : !analytics ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Analytics not available
              </h3>
              <button
                onClick={() => router.push('/profile/activity')}
                className="mt-4 px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition"
              >
                View All Posts
              </button>
            </div>
          ) : (
            <>
          {/* Back Button */}
          <button
            onClick={() => router.push('/profile/activity')}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Activity
          </button>

          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
                  <BarChart3 className="w-8 h-8 text-blue-700" />
                  Post Analytics
                </h1>
                <p className="text-gray-600">
                  Published {new Date(analytics.publishedDate).toLocaleDateString('en-US', { 
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </div>
              <div className="flex gap-2">
                <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Export
                </button>
                <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2">
                  <ExternalLink className="w-4 h-4" />
                  View Post
                </button>
              </div>
            </div>
          </div>

          {/* Time Range Selector */}
          <div className="mb-6 flex gap-2">
            {(['7d', '30d', 'all'] as const).map(range => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-2 rounded-full font-semibold transition ${
                  timeRange === range
                    ? 'bg-blue-700 text-white'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-gray-300'
                }`}
              >
                {range === '7d' ? 'Last 7 Days' : range === '30d' ? 'Last 30 Days' : 'All Time'}
              </button>
            ))}
          </div>

          {/* Post Preview */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h3 className="text-sm font-semibold text-gray-600 mb-3">POST CONTENT</h3>
            <p className="text-gray-900 whitespace-pre-wrap">{analytics.content}</p>
          </div>

          {/* Overview Stats */}
          <div className="grid md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <Eye className="w-8 h-8 text-blue-600" />
                <span className="text-sm font-semibold text-gray-600">,
                  {((analytics.uniqueViews / analytics.totalImpressions) * 100).toFixed(1)}% unique
                </span>
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">,
                {analytics.totalImpressions.toLocaleString()}
              </p>
              <p className="text-sm text-gray-600">Total Impressions</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <ThumbsUp className="w-8 h-8 text-green-600" />
                <span className="text-sm font-semibold text-green-600">,
                  {((analytics.reactions / analytics.uniqueViews) * 100).toFixed(1)}% rate
                </span>
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">,
                {analytics.reactions.toLocaleString()}
              </p>
              <p className="text-sm text-gray-600">Reactions</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <MessageSquare className="w-8 h-8 text-purple-600" />
                <span className="text-sm font-semibold text-purple-600">,
                  {analytics.comments + analytics.shares} total
                </span>
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">,
                {analytics.comments.toLocaleString()}
              </p>
              <p className="text-sm text-gray-600">Comments</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <Target className="w-8 h-8 text-orange-600" />
                <span className="text-sm font-semibold text-orange-600">
                  Excellent
                </span>
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">,
                {analytics.engagementRate}%
              </p>
              <p className="text-sm text-gray-600">Engagement Rate</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">,
            {/* Views Over Time */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-700" />
                Views Over Time
              </h3>
              <div className="h-64 flex items-end justify-between gap-2">
                {analytics.viewsByDay.map((data, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                    <div className="relative w-full group">
                      <div
                        className="w-full bg-blue-600 rounded-t-lg transition-all hover:bg-blue-700 cursor-pointer"
                        style={{ height: `${(data.views / maxViews) * 200}px` }}
                      >
                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                          {data.views.toLocaleString()} views
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-gray-600">
                      {new Date(data.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Engagement Breakdown */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-green-700" />
                Engagement Breakdown
              </h3>
              <div className="space-y-4">,
                {[
                  { label: 'Reactions', value: analytics.reactions, color: 'bg-green-600', icon: ThumbsUp },
                  { label: 'Comments', value: analytics.comments, color: 'bg-purple-600', icon: MessageSquare },
                  { label: 'Shares', value: analytics.shares, color: 'bg-blue-600', icon: Share2 },
                  { label: 'Clicks', value: analytics.clicks, color: 'bg-orange-600', icon: Target }
                ].map((item, idx) => {
                  const total = analytics.reactions + analytics.comments + analytics.shares + analytics.clicks
                  const percentage = (item.value / total) * 100
                  const Icon = item.icon
                  return (
                    <div key={idx}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-gray-600" />
                          <span className="font-semibold text-gray-900">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-gray-600">{percentage.toFixed(1)}%</span>
                          <span className="font-bold text-gray-900">{item.value.toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`${item.color} h-2 rounded-full transition-all`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Demographics */}
          <div className="grid lg:grid-cols-3 gap-6 mb-6">,
            {/* Industries */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-700" />
                Top Industries
              </h3>
              <div className="space-y-4">,
                {analytics.demographics.industries.map((industry, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-900">{industry.name}</span>
                      <span className="text-sm text-gray-600">{industry.percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${industry.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Seniority */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Target className="w-5 h-5 text-purple-700" />
                Seniority Levels
              </h3>
              <div className="space-y-4">,
                {analytics.demographics.seniority.map((level, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-900">{level.level}</span>
                      <span className="text-sm text-gray-600">{level.percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full transition-all"
                        style={{ width: `${level.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Locations */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Target className="w-5 h-5 text-green-700" />
                Top Locations
              </h3>
              <div className="space-y-4">,
                {analytics.demographics.locations.map((location, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-900">{location.city}</span>
                      <span className="text-sm text-gray-600">{location.percentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all"
                        style={{ width: `${location.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Reaction Breakdown */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <ThumbsUp className="w-5 h-5 text-yellow-700" />
              Reaction Types
            </h3>
            <div className="grid md:grid-cols-4 gap-4">,
              {analytics.topReactions.map((reaction, idx) => (
                <div key={idx} className="bg-gray-50 rounded-lg p-6 text-center">
                  <p className="text-3xl mb-2">,
                    {reaction.type === 'Like' && '👍'}, {reaction.type === 'Love' && '❤️'}, {reaction.type === 'Insightful' && '💡'}, {reaction.type === 'Celebrate' && '🎉'}
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mb-1">,
                    {reaction.count.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600">{reaction.type}</p>
                </div>
              ))}
            </div>
          </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
