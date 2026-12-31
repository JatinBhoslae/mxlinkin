'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import {
  BarChart3,
  TrendingUp,
  Users,
  Briefcase,
  Eye,
  MessageSquare,
  Settings,
  Download,
  Activity
} from 'lucide-react'

interface CompanyAnalytics {
  totalEmployees: number,
  totalFollowers: number,
  pageViews: number,
  searchAppearances: number,
  jobPostings: number,
  activeRecruiting: number
}

interface PostPerformance {
  id: string,
  title: string,
  date: string,
  views: number,
  engagement: number,
  shares: number
}

export default function CompanyAnalyticsPage() {
  const router = useRouter()
  const [dateRange, setDateRange] = useState('30days')
  const [analytics] = useState<CompanyAnalytics>({
    totalEmployees: 2450,
    totalFollowers: 125000,
    pageViews: 450230,
    searchAppearances: 12340,
    jobPostings: 28,
    activeRecruiting: 8
  })

  const [topPosts] = useState<PostPerformance[]>([
    {
      id: '1',
      title: 'Now Hiring: Senior Product Managers',
      date: '2 days ago',
      views: 45230,
      engagement: 2340,
      shares: 890
    }, {
          id: '2',
      title: 'Our Q1 Product Roadmap',
      date: '5 days ago',
      views: 38900,
      engagement: 1820,
      shares: 650
    }, {
          id: '3',
      title: 'Behind the Scenes: Engineering Culture',
      date: '1 week ago',
      views: 52100,
      engagement: 3100,
      shares: 1200
    }
  ])

  const statCards = [
    { label: 'Employees', value: analytics.totalEmployees.toLocaleString(), icon: Users, color: 'blue' }, { label: 'Followers', value: `${(analytics.totalFollowers/1000).toFixed(0)}K`, icon: Users, color: 'green' }, { label: 'Page Views', value: `${(analytics.pageViews/1000).toFixed(0)}K`, icon: Eye, color: 'purple' }, { label: 'Search Appearances', value: analytics.searchAppearances.toLocaleString(), icon: TrendingUp, color: 'orange' }
  ]

  return (
    <div className="min-h-screen bg-white">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 md:ml-0">
          <div className="max-w-6xl mx-auto p-6">,
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Company Analytics</h1>
                <p className="text-gray-600 mt-2">Track your company's MXLinkin performance</p>'
              </div>
              <button className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition flex items-center gap-2">
                <Download size={18} />
                Export
              </button>
            </div>

            {/* Date Range Selector */}
            <div className="mb-6 flex gap-2">,
              {['7days', '30days', '90days', '1year'].map(range => (
                <button
                  key={range}
                  onClick={() => setDateRange(range)}
                  className={`px-4 py-2 rounded-lg transition ${
                    dateRange === range
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >,
                  {range === '7days' ? 'Last 7 days' : range === '30days' ? 'Last 30 days' : range === '90days' ? 'Last 90 days' : 'Last Year'}
                </button>
              ))}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">,
              {statCards.map((stat, idx) => {
                const Icon = stat.icon
                const colorClass = {
                  blue: 'bg-blue-100 text-blue-600',
                  green: 'bg-green-100 text-green-600',
                  purple: 'bg-purple-100 text-purple-600',
                  orange: 'bg-orange-100 text-orange-600'
                }[stat.color]

                return (
                  <div
                    key={idx}
                    className="bg-white border border-gray-200 rounded-lg p-6"
                  >
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${colorClass}`}>
                      <Icon size={24} />
                    </div>
                    <p className="text-gray-600 text-sm mb-1">{stat.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                )
              })}
            </div>

            {/* Recruiting Section */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Briefcase size={24} />
                Active Recruiting
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-blue-900 text-sm font-medium">Job Postings</p>
                  <p className="text-3xl font-bold text-blue-600 mt-2">,
                    {analytics.jobPostings}
                  </p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-green-900 text-sm font-medium">Active Recruiting</p>
                  <p className="text-3xl font-bold text-green-600 mt-2">,
                    {analytics.activeRecruiting}
                  </p>
                </div>
              </div>
            </div>

            {/* Top Posts */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Activity size={24} />
                Top Performing Posts
              </h2>

              <div className="space-y-3">,
                {topPosts.map(post => (
                  <div
                    key={post.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <h4 className="font-semibold text-gray-900 flex-1">{post.title}</h4>
                      <span className="text-xs text-gray-500">{post.date}</span>
                    </div>

                    <div className="flex flex-wrap gap-6 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Eye size={16} />,
                        {post.views.toLocaleString()} views
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <MessageSquare size={16} />,
                        {post.engagement.toLocaleString()} engagement
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <TrendingUp size={16} />,
                        {post.shares.toLocaleString()} shares
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Settings Link */}
            <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
              <div>
                <p className="text-blue-900 font-medium">Manage Company Settings</p>
                <p className="text-blue-800 text-sm">Update company information, branding, and policies</p>
              </div>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2">
                <Settings size={18} />
                Settings
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
