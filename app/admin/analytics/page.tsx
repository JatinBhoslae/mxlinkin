'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { TrendingUp, Users, FileText, AlertTriangle, CheckCircle, Clock, Activity, BarChart3, Eye, MessageSquare, Heart } from 'lucide-react'

interface AnalyticsData {
  overview: {
    totalUsers: number,
    activeUsers: number,
    newUsersToday: number,
    totalPosts: number,
    totalJobs: number,
    totalCourses: number
  },
  userGrowth: Array<{ date: string; users: number }>,
  contentStats: {
    postsToday: number,
    commentsToday: number,
    reactionsToday: number,
    sharesToday: number
  },
  moderationStats: {
    pendingReports: number,
    resolvedToday: number,
    totalReportsThisWeek: number,
    averageResponseTime: string
  },
  engagement: {
    dailyActiveUsers: number,
    weeklyActiveUsers: number,
    monthlyActiveUsers: number,
    averageSessionDuration: string
  },
  topContent: Array<{
    id: string,
    type: 'post' | 'job' | 'course',
    title: string,
    author: string,
    views: number,
    engagement: number
  }>,
  platformHealth: {
    uptime: string,
    apiResponseTime: string,
    errorRate: string,
    serverLoad: string
  }
}

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | '90d'>('7d')

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    setAnalytics({
      overview: {
        totalUsers: 125840,
        activeUsers: 48920,
        newUsersToday: 342,
        totalPosts: 456789,
        totalJobs: 12450,
        totalCourses: 890
      },
      userGrowth: [
        { date: '2026-01-25', users: 124500 }, { date: '2026-01-26', users: 124890 }, { date: '2026-01-27', users: 125120 }, { date: '2026-01-28', users: 125340 }, { date: '2026-01-29', users: 125560 }, { date: '2026-01-30', users: 125720 }, { date: '2026-01-31', users: 125840 }
      ],
      contentStats: {
        postsToday: 1256,
        commentsToday: 3421,
        reactionsToday: 8934,
        sharesToday: 567
      },
      moderationStats: {
        pendingReports: 23,
        resolvedToday: 45,
        totalReportsThisWeek: 187,
        averageResponseTime: '2.3 hours'
      },
      engagement: {
        dailyActiveUsers: 48920,
        weeklyActiveUsers: 87650,
        monthlyActiveUsers: 112340,
        averageSessionDuration: '18m 42s'
      },
      topContent: [
        {
          id: '1',
          type: 'post',
          title: 'Breaking: New AI Features Announced',
          author: 'Sarah Johnson',
          views: 45680,
          engagement: 8934
        },
        {
          id: '2',
          type: 'job',
          title: 'Senior Software Engineer at Google',
          author: 'Google',
          views: 23450,
          engagement: 4521
        }, {
          id: '3',
          type: 'course',
          title: 'Advanced React Patterns',
          author: 'Michael Chen',
          views: 18760,
          engagement: 3245
        }, {
          id: '4',
          type: 'post',
          title: 'Industry Insights: Tech Trends 2026',
          author: 'Emily Rodriguez',
          views: 15230,
          engagement: 2876
        }, {
          id: '5',
          type: 'job',
          title: 'Product Manager at Meta',
          author: 'Meta',
          views: 12890,
          engagement: 2134
        }
      ],
      platformHealth: {
        uptime: '99.98%',
        apiResponseTime: '45ms',
        errorRate: '0.02%',
        serverLoad: '34%'
      }
    })

    setLoading(false)
  }

  const StatCard = ({ icon: Icon, label, value, change, color }: any) => (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-gray-600 text-sm mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>,
          {change && (
            <p className={`text-sm mt-2 flex items-center gap-1 ${
              change.startsWith('+') ? 'text-green-600' : 'text-red-600'
            }`}>
              <TrendingUp className="w-4 h-4" />
              {change} vs yesterday
            </p>
          )}
        </div>
        <div className={`w-14 h-14 ${color} rounded-lg flex items-center justify-center`}>
          <Icon className="w-7 h-7 text-white" />
        </div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="w-full">
        
        <div className="flex">
          
          <main className="flex-1 max-w-[1400px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="grid md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-32 bg-gray-300 rounded"></div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      
      <div className="flex">
        
        <main className="flex-1 max-w-[1400px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <BarChart3 className="w-8 h-8 text-blue-700" />
                Platform Analytics
              </h1>
              <div className="flex gap-2">
                {(['24h', '7d', '30d', '90d'] as const).map(range => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-4 py-2 rounded-lg font-semibold transition ${
                      timeRange === range
                        ? 'bg-blue-700 text-white'
                        : 'bg-white border border-gray-200 text-gray-900'
                    }`}
                  >,
                    {range === '24h' ? '24 Hours' : range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : '90 Days'}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-gray-600">
              Real-time platform metrics and insights
            </p>
          </div>

          {/* Overview Stats */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              icon={Users}
              label="Total Users"
              value={analytics?.overview.totalUsers.toLocaleString()}
              change="+2.4%"
              color="bg-blue-600"
            />
            <StatCard
              icon={Activity}
              label="Active Users"
              value={analytics?.overview.activeUsers.toLocaleString()}
              change="+5.7%"
              color="bg-green-600"
            />
            <StatCard
              icon={FileText}
              label="Total Posts"
              value={analytics?.overview.totalPosts.toLocaleString()}
              change="+12.3%"
              color="bg-purple-600"
            />
            <StatCard
              icon={AlertTriangle}
              label="Pending Reports"
              value={analytics?.moderationStats.pendingReports}
              color="bg-orange-600"
            />
          </div>

          {/* User Growth Chart */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">User Growth Trend</h2>
            <div className="h-64 flex items-end justify-between gap-2">
              {analytics?.userGrowth.map((data, index) => {
                const maxUsers = Math.max(...analytics.userGrowth.map(d => d.users))
                const height = (data.users / maxUsers) * 100
                return (
                  <div key={index} className="flex-1 flex flex-col items-center">
                    <div
                      className="w-full bg-blue-600 rounded-t-lg hover:bg-blue-700 transition cursor-pointer relative group"
                      style={{ height: `${height}%` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                        {data.users.toLocaleString()} users
                      </div>
                    </div>
                    <span className="text-xs text-gray-600 mt-2">
                      {new Date(data.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Content & Engagement Stats */}
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* Content Stats */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Today's Content Activity</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-blue-600" />
                    <span className="text-gray-700">Posts</span>
                  </div>
                  <span className="text-xl font-bold text-gray-900">
                    {analytics?.contentStats.postsToday.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-5 h-5 text-green-600" />
                    <span className="text-gray-700">Comments</span>
                  </div>
                  <span className="text-xl font-bold text-gray-900">
                    {analytics?.contentStats.commentsToday.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Heart className="w-5 h-5 text-red-600" />
                    <span className="text-gray-700">Reactions</span>
                  </div>
                  <span className="text-xl font-bold text-gray-900">
                    {analytics?.contentStats.reactionsToday.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                    <span className="text-gray-700">Shares</span>
                  </div>
                  <span className="text-xl font-bold text-gray-900">
                    {analytics?.contentStats.sharesToday.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Engagement Stats */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">User Engagement</h2>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700">Daily Active Users</span>
                    <span className="text-xl font-bold text-gray-900">
                      {analytics?.engagement.dailyActiveUsers.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-green-600" style={{ width: '65%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700">Weekly Active Users</span>
                    <span className="text-xl font-bold text-gray-900">
                      {analytics?.engagement.weeklyActiveUsers.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600" style={{ width: '85%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700">Monthly Active Users</span>
                    <span className="text-xl font-bold text-gray-900">
                      {analytics?.engagement.monthlyActiveUsers.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-600" style={{ width: '95%' }} />
                  </div>
                </div>
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">Avg Session Duration</span>
                    <span className="text-xl font-bold text-green-600">
                      {analytics?.engagement.averageSessionDuration}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Content */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Top Performing Content</h2>
            <div className="space-y-3">
              {analytics?.topContent.map((content, index) => (
                <div
                  key={content.id}
                  className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                >
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{content.title}</h3>
                      <span className={`px-2 py-0.5 text-xs rounded-full ${
                        content.type === 'post' ? 'bg-blue-100 text-blue-700' :
                        content.type === 'job' ? 'bg-green-100 text-green-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        {content.type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">by {content.author}</p>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-1 text-gray-600">
                      <Eye className="w-4 h-4" />
                      <span>{content.views.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1 text-gray-600">
                      <Activity className="w-4 h-4" />
                      <span>{content.engagement.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Platform Health & Moderation */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Platform Health */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Platform Health</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Uptime</span>
                  <span className="text-xl font-bold text-green-600">
                    {analytics?.platformHealth.uptime}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">API Response Time</span>
                  <span className="text-xl font-bold text-green-600">
                    {analytics?.platformHealth.apiResponseTime}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Error Rate</span>
                  <span className="text-xl font-bold text-green-600">
                    {analytics?.platformHealth.errorRate}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Server Load</span>
                  <span className="text-xl font-bold text-blue-600">
                    {analytics?.platformHealth.serverLoad}
                  </span>
                </div>
              </div>
            </div>

            {/* Moderation Stats */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Moderation Overview</h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-orange-600" />
                    <span className="text-gray-700">Pending Reports</span>
                  </div>
                  <span className="text-xl font-bold text-orange-600">
                    {analytics?.moderationStats.pendingReports}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-gray-700">Resolved Today</span>
                  </div>
                  <span className="text-xl font-bold text-green-600">
                    {analytics?.moderationStats.resolvedToday}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-blue-600" />
                    <span className="text-gray-700">This Week Total</span>
                  </div>
                  <span className="text-xl font-bold text-blue-600">
                    {analytics?.moderationStats.totalReportsThisWeek}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Avg Response Time</span>
                  <span className="text-xl font-bold text-gray-900">
                    {analytics?.moderationStats.averageResponseTime}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
