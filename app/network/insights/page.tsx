'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { 
  Users, 
  TrendingUp, 
  UserPlus, 
  Target, 
  Eye, 
  MapPin, 
  Briefcase, 
  Building2,
  Star,
  ArrowRight,
  Calendar
} from 'lucide-react'

interface NetworkGrowth {
  date: string,
  connections: number,
  profileViews: number
}

interface ConnectionInsight {
  category: string,
  count: number,
  percentage: number,
  change: number
}

interface RecommendedConnection {
  id: string,
  name: string,
  title: string,
  company: string,
  location: string,
  mutualConnections: number,
  avatarUrl: string,
  reason: string
}

interface NetworkStats {
  totalConnections: number,
  connectionGrowth: number,
  profileViews: number,
  profileViewsChange: number,
  searchAppearances: number,
  searchAppearancesChange: number,
  postViews: number,
  postViewsChange: number
}

export default function NetworkInsightsPage() {
  const router = useRouter()
  const [stats, setStats] = useState<NetworkStats | null>(null)
  const [growthData, setGrowthData] = useState<NetworkGrowth[]>([])
  const [insights, setInsights] = useState<ConnectionInsight[]>([])
  const [recommendations, setRecommendations] = useState<RecommendedConnection[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')

  useEffect(() => {
    fetchNetworkInsights()
  }, [timeRange])

  const fetchNetworkInsights = async () => {
    setLoading(true)
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setStats({
      totalConnections: 1245,
      connectionGrowth: 8.3,
      profileViews: 3420,
      profileViewsChange: 12.5,
      searchAppearances: 856,
      searchAppearancesChange: 15.2,
      postViews: 12340,
      postViewsChange: 23.4
    })

    setGrowthData([
      { date: '2026-01-01', connections: 1180, profileViews: 280 }, { date: '2026-01-05', connections: 1192, profileViews: 310 }, { date: '2026-01-10', connections: 1205, profileViews: 295 }, { date: '2026-01-15', connections: 1218, profileViews: 320 }, { date: '2026-01-20', connections: 1230, profileViews: 340 }, { date: '2026-01-25', connections: 1238, profileViews: 360 }, { date: '2026-01-31', connections: 1245, profileViews: 380 }
    ])

    setInsights([
      {
        category: 'Software Engineers',
        count: 324,
        percentage: 26,
        change: 5.2 }, {
        category: 'Product Managers',
        count: 187,
        percentage: 15,
        change: 8.1 }, {
        category: 'Designers',
        count: 149,
        percentage: 12,
        change: 3.4 }, {
        category: 'Data Scientists',
        count: 124,
        percentage: 10,
        change: 12.3 }, {
        category: 'Marketing',
        count: 112,
        percentage: 9,
        change: -2.1 }, {
        category: 'Other',
        count: 349,
        percentage: 28,
        change: 1.8
      }
    ])

    setRecommendations([
      {
        id: '1',
        name: 'Sarah Chen',
        title: 'Senior Product Manager',
        company: 'Meta',
        location: 'Menlo Park, CA',
        mutualConnections: 23,
        avatarUrl: 'https://i.pravatar.cc/150?img=1',
        reason: '23 mutual connections including Alex Johnson and Maria Garcia'
      }, {
          id: '2',
        name: 'Michael Rodriguez',
        title: 'Staff Software Engineer',
        company: 'Google',
        location: 'Mountain View, CA',
        mutualConnections: 18,
        avatarUrl: 'https://i.pravatar.cc/150?img=2',
        reason: 'Works at Google • Attended Stanford University'
      }, {
          id: '3',
        name: 'Emily Park',
        title: 'UX Design Lead',
        company: 'Apple',
        location: 'Cupertino, CA',
        mutualConnections: 15,
        avatarUrl: 'https://i.pravatar.cc/150?img=3',
        reason: 'You have 15 mutual connections in the Design industry'
      }, {
          id: '4',
        name: 'David Kim',
        title: 'VP of Engineering',
        company: 'Airbnb',
        location: 'San Francisco, CA',
        mutualConnections: 12,
        avatarUrl: 'https://i.pravatar.cc/150?img=4',
        reason: 'You both follow Engineering Leadership topics'
      }, {
          id: '5',
        name: 'Jessica Thompson',
        title: 'Data Science Manager',
        company: 'Netflix',
        location: 'Los Gatos, CA',
        mutualConnections: 10,
        avatarUrl: 'https://i.pravatar.cc/150?img=5',
        reason: 'Similar skills: Machine Learning, Python, Data Analysis'
      }
    ])

    setLoading(false)
  }

  const maxConnections = Math.max(...growthData.map(d => d.connections))
  const maxViews = Math.max(...growthData.map(d => d.profileViews))

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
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
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <TrendingUp className="w-8 h-8 text-blue-700" />
              Network Insights
            </h1>
            <p className="text-gray-600">
              Understand your network growth and discover valuable connections
            </p>
          </div>

          {/* Time Range Selector */}
          <div className="mb-6 flex gap-2">
            {(['7d', '30d', '90d'] as const).map(range => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-4 py-2 rounded-full font-semibold transition ${
                  timeRange === range
                    ? 'bg-blue-700 text-white'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-gray-300'
                }`}
              >
                {range === '7d' ? 'Last 7 Days' : range === '30d' ? 'Last 30 Days' : 'Last 90 Days'}
              </button>
            ))}
          </div>

          {/* Stats Cards */}
          {stats && (
            <div className="grid md:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Users className="w-8 h-8 text-blue-600" />
                  <span className="text-sm font-semibold text-green-600 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    +{stats.connectionGrowth}%
                  </span>
                </div>
                <p className="text-3xl font-bold text-gray-900 mb-1">
                  {stats.totalConnections.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Total Connections</p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Eye className="w-8 h-8 text-green-600" />
                  <span className="text-sm font-semibold text-green-600 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    +{stats.profileViewsChange}%
                  </span>
                </div>
                <p className="text-3xl font-bold text-gray-900 mb-1">
                  {stats.profileViews.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Profile Views</p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Target className="w-8 h-8 text-purple-600" />
                  <span className="text-sm font-semibold text-green-600 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    +{stats.searchAppearancesChange}%
                  </span>
                </div>
                <p className="text-3xl font-bold text-gray-900 mb-1">
                  {stats.searchAppearances.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Search Appearances</p>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-2">
                  <Eye className="w-8 h-8 text-orange-600" />
                  <span className="text-sm font-semibold text-green-600 flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    +{stats.postViewsChange}%
                  </span>
                </div>
                <p className="text-3xl font-bold text-gray-900 mb-1">
                  {stats.postViews.toLocaleString()}
                </p>
                <p className="text-sm text-gray-600">Post Views</p>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            {/* Connection Growth Chart */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-700" />
                Connection Growth
              </h3>
              <div className="h-64 flex items-end justify-between gap-2">
                {growthData.map((data, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                    <div className="relative w-full group">
                      <div
                        className="w-full bg-blue-600 rounded-t-lg transition-all hover:bg-blue-700 cursor-pointer"
                        style={{ height: `${(data.connections / maxConnections) * 200}px` }}
                      >
                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                          {data.connections} connections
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

            {/* Profile Views Chart */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <Eye className="w-5 h-5 text-green-700" />
                Profile Views Trend
              </h3>
              <div className="h-64 flex items-end justify-between gap-2">
                {growthData.map((data, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                    <div className="relative w-full group">
                      <div
                        className="w-full bg-green-600 rounded-t-lg transition-all hover:bg-green-700 cursor-pointer"
                        style={{ height: `${(data.profileViews / maxViews) * 200}px` }}
                      >
                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                          {data.profileViews} views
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
          </div>

          {/* Connection Breakdown */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-purple-700" />
              Connection Breakdown by Role
            </h3>
            <div className="space-y-4">
              {insights.map((insight, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-gray-900">{insight.category}</span>
                      <span className="text-sm text-gray-600">
                        {insight.count} connections
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-gray-600">{insight.percentage}%</span>
                      <span className={`text-sm font-semibold flex items-center gap-1 ${
                        insight.change >= 0 
                          ? 'text-green-600'
                          : 'text-red-600'
                      }`}>
                        <TrendingUp className={`w-4 h-4 ${insight.change < 0 ? 'rotate-180' : ''}`} />
                        {Math.abs(insight.change)}%
                      </span>
                      </div>
                    </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-purple-600 h-2 rounded-full transition-all"
                      style={{ width: `${insight.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Connections */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-700" />
                Recommended Connections
              </h3>
              <button
                onClick={() => router.push('/mynetwork/grow')}
                className="text-blue-700 font-semibold hover:underline flex items-center gap-1"
              >
                See all
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              {recommendations.map(person => (
                <div
                  key={person.id}
                  className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition"
                >
                  <img
                    src={person.avatarUrl}
                    alt={person.name}
                    className="w-16 h-16 rounded-full"
                  />
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 mb-1">{person.name}</h4>
                    <p className="text-sm text-gray-700 mb-1">{person.title}</p>
                    <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-2">
                      <span className="flex items-center gap-1">
                        <Building2 className="w-4 h-4" />
                        {person.company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {person.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {person.mutualConnections} mutual connections
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">
                      {person.reason}
                    </p>
                    <button className="px-4 py-2 border-2 border-blue-700 text-blue-700 rounded-full font-semibold hover:bg-blue-50 transition flex items-center gap-2">
                      <UserPlus className="w-4 h-4" />
                      Connect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}