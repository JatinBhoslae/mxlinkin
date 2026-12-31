'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Eye,
  ThumbsUp,
  MessageSquare,
  Share2,
  Calendar,
  FileText,
  Video,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Clock,
  Award,
  Globe,
  Filter,
  Download
} from 'lucide-react'

interface AnalyticsOverview {
  totalViews: number,
  viewsChange: number,
  totalFollowers: number,
  followersChange: number,
  totalPosts: number,
  postsChange: number,
  avgEngagement: number,
  engagementChange: number
}

interface PostAnalytics {
  id: string,
  type: 'post' | 'article' | 'video',
  title: string,
  publishedAt: string,
  views: number,
  impressions: number,
  reactions: number,
  comments: number,
  shares: number,
  clicks: number,
  engagementRate: number,
  reachRate: number
}

interface AudienceInsight {
  category: string,
  data: { label: string; value: number; percentage: number }[]
}

export function CreatorAnalyticsClient() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('30days')
  const [overview, setOverview] = useState<AnalyticsOverview>({
    totalViews: 45680,
    viewsChange: 23.7,
    totalFollowers: 12450,
    followersChange: 15.3,
    totalPosts: 24,
    postsChange: 9.1,
    avgEngagement: 5.8,
    engagementChange: 12.4
  })
  const [topPosts, setTopPosts] = useState<PostAnalytics[]>([])
  const [audienceInsights, setAudienceInsights] = useState<AudienceInsight[]>([])

  useEffect(() => {
    fetchAnalytics()
  }, [timeRange])

  const fetchAnalytics = async () => {
    setLoading(true)
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setTopPosts([
      {
        id: '1',
        type: 'article',
        title: 'The Future of AI in Software Development',
        publishedAt: '2026-01-28T10:00:00Z',
        views: 8420,
        impressions: 15680,
        reactions: 567,
        comments: 89,
        shares: 124,
        clicks: 342,
        engagementRate: 9.3,
        reachRate: 53.7
      },
      {
        id: '2',
        type: 'video',
        title: 'Building Scalable Systems: A Deep Dive',
        publishedAt: '2026-01-25T14:00:00Z',
        views: 6830,
        impressions: 12340,
        reactions: 445,
        comments: 67,
        shares: 98,
        clicks: 267,
        engagementRate: 8.9,
        reachRate: 55.3
      },
      {
        id: '3',
        type: 'post',
        title: 'My Journey from Junior to Senior Engineer',
        publishedAt: '2026-01-22T09:00:00Z',
        views: 5640,
        impressions: 9870,
        reactions: 389,
        comments: 78,
        shares: 56,
        clicks: 198,
        engagementRate: 9.3,
        reachRate: 57.1
      },
      {
        id: '4',
        type: 'article',
        title: 'Best Practices for Code Reviews',
        publishedAt: '2026-01-18T11:00:00Z',
        views: 4520,
        impressions: 8230,
        reactions: 312,
        comments: 45,
        shares: 67,
        clicks: 156,
        engagementRate: 7.8,
        reachRate: 54.9
      },
      {
        id: '5',
        type: 'post',
        title: 'Quick tip: Using TypeScript Generics',
        publishedAt: '2026-01-15T16:00:00Z',
        views: 3890,
        impressions: 7120,
        reactions: 278,
        comments: 34,
        shares: 45,
        clicks: 134,
        engagementRate: 7.5,
        reachRate: 54.6
      }
    ])

    setAudienceInsights([
      {
        category: 'Job Functions',
        data: [
          { label: 'Engineering', value: 4580, percentage: 45 },
          { label: 'Product Management', value: 2490, percentage: 24 },
          { label: 'Data Science', value: 1560, percentage: 15 },
          { label: 'Design', value: 1040, percentage: 10 },
          { label: 'Other', value: 620, percentage: 6 }
        ]
      },
      {
        category: 'Seniority Levels',
        data: [
          { label: 'Senior', value: 3860, percentage: 38 },
          { label: 'Mid-Level', value: 3240, percentage: 32 },
          { label: 'Entry Level', value: 2180, percentage: 21 },
          { label: 'Executive', value: 910, percentage: 9 }
        ]
      },
      {
        category: 'Company Size',
        data: [
          { label: '1000+ employees', value: 4120, percentage: 40 },
          { label: '100-1000', value: 3370, percentage: 33 },
          { label: '10-100', value: 1870, percentage: 18 },
          { label: '1-10', value: 930, percentage: 9 }
        ]
      },
      {
        category: 'Top Locations',
        data: [
          { label: 'San Francisco Bay Area', value: 3240, percentage: 32 },
          { label: 'New York City', value: 2490, percentage: 24 },
          { label: 'Seattle', value: 1560, percentage: 15 },
          { label: 'Los Angeles', value: 1250, percentage: 12 },
          { label: 'Other', value: 1700, percentage: 17 }
        ]
      }
    ])

    setLoading(false)
  }

  const getContentTypeColor = (type: string) => {
    switch (type) {
      case 'article':
        return 'bg-blue-100 text-blue-700'
      case 'video':
        return 'bg-red-100 text-red-700'
      case 'post':
        return 'bg-green-100 text-green-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'article':
        return <FileText className="w-4 h-4" />
      case 'video':
        return <Video className="w-4 h-4" />
      case 'post':
        return <MessageSquare className="w-4 h-4" />
      default:
        return <FileText className="w-4 h-4" />
    }
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-1/3"></div>
          <div className="h-64 bg-gray-300 rounded"></div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => router.push('/creator/mode')}
          className="text-blue-700 hover:underline mb-4 flex items-center gap-2"
        >
          ← Back to Creator Mode
        </button>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
              <BarChart3 className="w-8 h-8 text-blue-700" />
              Creator Analytics
            </h1>
            <p className="text-gray-600">
              Deep insights into your content performance
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="7days">Last 7 days</option>
              <option value="30days">Last 30 days</option>
              <option value="90days">Last 90 days</option>
              <option value="365days">Last year</option>
            </select>
            <button className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <Eye className="w-12 h-12 text-blue-700 opacity-20" />
            <span className={`text-sm font-semibold flex items-center gap-1 ${
              overview.viewsChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {overview.viewsChange >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />} {Math.abs(overview.viewsChange)}%
            </span>
          </div>
          <p className="text-gray-600 text-sm mb-1">Total Views</p>
          <p className="text-3xl font-bold text-gray-900">
            {overview.totalViews.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <Users className="w-12 h-12 text-green-700 opacity-20" />
            <span className={`text-sm font-semibold flex items-center gap-1 ${
              overview.followersChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {overview.followersChange >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />} {Math.abs(overview.followersChange)}%
            </span>
          </div>
          <p className="text-gray-600 text-sm mb-1">Followers</p>
          <p className="text-3xl font-bold text-gray-900">
            {overview.totalFollowers.toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <FileText className="w-12 h-12 text-purple-700 opacity-20" />
            <span className={`text-sm font-semibold flex items-center gap-1 ${
              overview.postsChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {overview.postsChange >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />} {Math.abs(overview.postsChange)}%
            </span>
          </div>
          <p className="text-gray-600 text-sm mb-1">Posts Published</p>
          <p className="text-3xl font-bold text-gray-900">
            {overview.totalPosts}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-12 h-12 text-orange-700 opacity-20" />
            <span className={`text-sm font-semibold flex items-center gap-1 ${
              overview.engagementChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {overview.engagementChange >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />} {Math.abs(overview.engagementChange)}%
            </span>
          </div>
          <p className="text-gray-600 text-sm mb-1">Avg. Engagement</p>
          <p className="text-3xl font-bold text-gray-900">
            {overview.avgEngagement}%
          </p>
        </div>
      </div>

      {/* Top Performing Content */}
      <div className="bg-white rounded-lg border border-gray-200 mb-8">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">Top Performing Content</h3>
          <p className="text-sm text-gray-600 mt-1">
            Your best content from the selected time period
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Content</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Impressions</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Views</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Reactions</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Comments</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase">Engagement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {topPosts.map(post => (
                <tr key={post.id} className="hover:bg-gray-50 cursor-pointer">
                  <td className="px-6 py-4">
                    <div className="flex items-start gap-3">
                      <span className={`mt-1 px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 ${getContentTypeColor(post.type)}`}>
                        {getContentIcon(post.type)}
                      </span>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 hover:text-blue-700">
                          {post.title}
                        </p>
                        <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                          <Clock className="w-3 h-3" />
                          {new Date(post.publishedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-900 font-semibold">
                    {post.impressions.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-gray-900 font-semibold">
                    {post.views.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-gray-900 font-semibold">
                    {post.reactions.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-gray-900 font-semibold">
                    {post.comments}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-bold">
                      {post.engagementRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audience Insights */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Globe className="w-6 h-6 text-blue-700" />
            Audience Insights
          </h3>
          <p className="text-sm text-gray-600 mt-1">
            Demographics and characteristics of your followers
          </p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {audienceInsights.map((insight, index) => (
              <div key={index}>
                <h4 className="font-bold text-gray-900 mb-4">{insight.category}</h4>
                <div className="space-y-3">
                  {insight.data.map((item, idx) => (
                    <div key={idx}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-900">{item.label}</span>
                        <span className="text-sm font-semibold text-gray-900">
                          {item.value.toLocaleString()} ({item.percentage}%)
                        </span>
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all"
                          style={{ width: `${item.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
