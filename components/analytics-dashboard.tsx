'use client'

import { useState, useEffect } from 'react'
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { TrendingUp, Users, Eye, MessageSquare, Share2, ThumbsUp } from 'lucide-react'

interface AnalyticsData {
  profileViews: number
  connectionRequests: number
  impressions: number
  engagementRate: number
  topPost: {
    content: string
    engagements: number
  }
  viewsByDay: Array<{ date: string; views: number }>
  engagementByType: Array<{ type: string; count: number }>
  visitorsBreakdown: Array<{ source: string; count: number }>
}

export function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch(`/api/analytics?range=${timeRange}`)
        const result = await response.json()
        setData(result.data)
      } catch (error) {
        console.error('Failed to fetch analytics:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchAnalytics()
  }, [timeRange])

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="animate-pulse bg-white rounded-lg border border-gray-200 p-6">
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            <div className="h-8 bg-gray-200 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    )
  }

  if (!data) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
        <p>Unable to load analytics data</p>
      </div>
    )
  }

  const COLORS = ['#0a66c2', '#57a4e5', '#70b5f9', '#dce6f1']

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#191919]">Your performance</h2>
            <p className="mt-1 text-sm text-[#666666]">A snapshot of your activity and audience.</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold text-[#666666]">
            <span className="sr-only">Analytics time range</span>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as '7d' | '30d' | '90d')}
              className="min-h-10 rounded-full border border-[#666666] bg-white px-4 text-sm font-semibold text-[#191919] outline-none transition-colors hover:bg-[#f3f2ef] focus:border-[#0a66c2] focus:ring-2 focus:ring-[#0a66c2]/20"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </label>
        </div>
      </section>

      <section aria-label="Performance metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#666666]">Profile views</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f3ff]">
              <Eye className="h-4 w-4 text-[#0a66c2]" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-semibold tracking-tight text-[#191919]">{data.profileViews.toLocaleString()}</p>
          <p className="mt-2 text-xs text-[#666666]">+12% from last period</p>
        </div>

        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#666666]">Connections</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f3ff]">
              <Users className="h-4 w-4 text-[#0a66c2]" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-semibold tracking-tight text-[#191919]">{data.connectionRequests.toLocaleString()}</p>
          <p className="mt-2 text-xs text-[#666666]">+8% from last period</p>
        </div>

        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#666666]">Impressions</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f3ff]">
              <TrendingUp className="h-4 w-4 text-[#0a66c2]" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-semibold tracking-tight text-[#191919]">{data.impressions.toLocaleString()}</p>
          <p className="mt-2 text-xs text-[#666666]">+15% from last period</p>
        </div>

        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#666666]">Engagement rate</p>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f3ff]">
              <MessageSquare className="h-4 w-4 text-[#0a66c2]" aria-hidden="true" />
            </span>
          </div>
          <p className="text-3xl font-semibold tracking-tight text-[#191919]">{data.engagementRate.toFixed(1)}%</p>
          <p className="mt-2 text-xs text-[#666666]">+2.3% from last period</p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-[#191919]">Profile views</h3>
            <p className="mt-1 text-sm text-[#666666]">Views over time</p>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.viewsByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
              <XAxis dataKey="date" stroke="#666666" tickLine={false} axisLine={false} />
              <YAxis stroke="#666666" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #d6d6d6', borderRadius: 8 }} />
              <Line
                type="monotone"
                dataKey="views"
                name="Views"
                stroke="#0a66c2"
                strokeWidth={3}
                dot={false}
                activeDot={{ fill: '#0a66c2', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-[#191919]">Engagement by type</h3>
            <p className="mt-1 text-sm text-[#666666]">How people interact with your content</p>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data.engagementByType}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ payload }) => `${payload.type}: ${payload.count}`}
                outerRadius={80}
                dataKey="count"
              >
                {data.engagementByType.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #d6d6d6', borderRadius: 8 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f3ff]">
              <ThumbsUp className="h-4 w-4 text-[#0a66c2]" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-[#191919]">Top performing post</h3>
              <p className="mt-1 text-sm text-[#666666]">Your most engaging content</p>
            </div>
          </div>
          <p className="text-sm leading-6 text-[#404040]">{data.topPost.content.substring(0, 150)}...</p>
          <div className="mt-5 flex items-center justify-between border-t border-[#e5e5e5] pt-4">
            <span className="text-sm text-[#666666]">Engagements</span>
            <span className="text-xl font-semibold text-[#0a66c2]">{data.topPost.engagements.toLocaleString()}</span>
          </div>
        </div>

        <div className="rounded-xl border border-[#d6d6d6] bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f3ff]">
              <Share2 className="h-4 w-4 text-[#0a66c2]" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-[#191919]">Profile visitors by source</h3>
              <p className="mt-1 text-sm text-[#666666]">Where visitors found your profile</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.visitorsBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
              <XAxis dataKey="source" stroke="#666666" tickLine={false} axisLine={false} />
              <YAxis stroke="#666666" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #d6d6d6', borderRadius: 8 }} />
              <Bar dataKey="count" name="Visitors" fill="#0a66c2" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
