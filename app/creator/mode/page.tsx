'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { 
  Sparkles, 
  TrendingUp,
  Eye,
  ThumbsUp,
  MessageSquare,
  Share2,
  Users,
  Video,
  FileText,
  BarChart3,
  Calendar,
  Award,
  Target,
  Download,
  Settings
} from 'lucide-react'

interface CreatorStats {
  followers: number,
  impressions: number,
  engagementRate: number,
  postViews: number,
  profileViews: number
}

interface ContentPerformance {
  id: string,
  type: 'post' | 'article' | 'video',
  title: string,
  publishedDate: string,
  views: number,
  likes: number,
  comments: number,
  shares: number,
  engagementRate: number
}

export default function CreatorModeDashboard() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<CreatorStats>({
    followers: 12543,
    impressions: 345678,
    engagementRate: 4.2,
    postViews: 89234,
    profileViews: 23456
  })
  const [content, setContent] = useState<ContentPerformance[]>([])
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')

  useEffect(() => {
    fetchCreatorData()
  }, [timeRange])

  const fetchCreatorData = async () => {
    setLoading(true)
    await new Promise(resolve => setTimeout(resolve, 900))
    
    setContent([
      {
        id: '1',
        type: 'post',
        title: 'The Future of AI in Software Development',
        publishedDate: '2026-01-28T10:00:00Z',
        views: 12450,
        likes: 842,
        comments: 156,
        shares: 234,
        engagementRate: 9.8
      },
      {
        id: '2',
        type: 'video',
        title: 'React 19: Complete Tutorial',
        publishedDate: '2026-01-25T14:00:00Z',
        views: 8923,
        likes: 567,
        comments: 98,
        shares: 145,
        engagementRate: 9.1
      },
      {
        id: '3',
        type: 'article',
        title: 'Building Scalable Systems: Best Practices',
        publishedDate: '2026-01-22T09:00:00Z',
        views: 15678,
        likes: 1023,
        comments: 234,
        shares: 456,
        engagementRate: 10.9
      },
      {
        id: '4',
        type: 'post',
        title: 'Career Growth Tips for Software Engineers',
        publishedDate: '2026-01-20T16:00:00Z',
        views: 6789,
        likes: 445,
        comments: 87,
        shares: 123,
        engagementRate: 9.6
      },
      {
        id: '5',
        type: 'video',
        title: 'Live Coding Session: Building a REST API',
        publishedDate: '2026-01-18T11:00:00Z',
        views: 9234,
        likes: 678,
        comments: 145,
        shares: 89,
        engagementRate: 9.9
      }
    ])

    setLoading(false)
  }

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <Video className="w-4 h-4" />
      case 'article':
        return <FileText className="w-4 h-4" />
      default:
        return <MessageSquare className="w-4 h-4" />
    }
  }

  const getContentTypeColor = (type: string) => {
    switch (type) {
      case 'video':
        return 'bg-red-100 text-red-700'
      case 'article':
        return 'bg-blue-100 text-blue-700'
      default:
        return 'bg-green-100 text-green-700'
    }
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
            <div className="animate-pulse space-y-4">
              <div className="h-8 bg-gray-300 rounded w-1/3"></div>
              <div className="h-64 bg-gray-300 rounded"></div>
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
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
                  <Sparkles className="w-8 h-8 text-yellow-500" />
                  Creator Mode Dashboard
                </h1>
                <p className="text-gray-600">
                  Track your content performance and grow your audience
                </p>
              </div>
              <div className="flex gap-3">
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value as any)}
                  className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>
                <button
                  onClick={() => router.push('/creator/analytics')}
                  className="px-6 py-3 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center gap-2"
                >
                  <BarChart3 className="w-5 h-5" />
                  Detailed Analytics
                </button>
                <button
                  onClick={() => router.push('/creator/tools')}
                  className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center gap-2"
                >
                  <Settings className="w-5 h-5" />
                  Creator Tools
                </button>
              </div>
            </div>
          </div>

          {/* Creator Mode Badge */}
          <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg p-6 mb-6 text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                  <Sparkles className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold mb-1">Creator Mode Active</h3>
                  <p className="text-yellow-100">You're reaching more people and growing your influence</p>
                </div>
              </div>
              <button className="px-6 py-3 bg-white/20 hover:bg-white/30 rounded-lg font-semibold transition">
                Manage Settings
              </button>
            </div>
          </div>

          {/* Key Stats */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-600 text-sm">Followers</p>
                <Users className="w-5 h-5 text-blue-700" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.followers)}</p>
              <p className="text-xs text-green-600 mt-1">+12.5% vs last period</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-600 text-sm">Impressions</p>
                <Eye className="w-5 h-5 text-purple-700" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.impressions)}</p>
              <p className="text-xs text-green-600 mt-1">+24.3% vs last period</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-600 text-sm">Engagement</p>
                <TrendingUp className="w-5 h-5 text-green-700" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats.engagementRate}%</p>
              <p className="text-xs text-green-600 mt-1">+1.2% vs last period</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-600 text-sm">Post Views</p>
                <Eye className="w-5 h-5 text-orange-700" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.postViews)}</p>
              <p className="text-xs text-green-600 mt-1">+18.7% vs last period</p>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-gray-600 text-sm">Profile Views</p>
                <Users className="w-5 h-5 text-teal-700" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.profileViews)}</p>
              <p className="text-xs text-green-600 mt-1">+15.2% vs last period</p>
            </div>
          </div>

          {/* Goals & Achievements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Target className="w-6 h-6 text-blue-700" />
                Your Goals
              </h3>
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-900">Reach 15K followers</p>
                    <p className="text-sm text-gray-600">12.5K / 15K</p>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600" style={{ width: '83%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-900">Post 20 times this month</p>
                    <p className="text-sm text-gray-600">14 / 20</p>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-green-600" style={{ width: '70%' }}></div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-900">5% engagement rate</p>
                    <p className="text-sm text-gray-600">4.2% / 5%</p>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full bg-purple-600" style={{ width: '84%' }}></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Award className="w-6 h-6 text-yellow-700" />
                Achievements
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
                  <div className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center text-white">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">10K Followers</p>
                    <p className="text-xs text-gray-600">Unlocked 2 days ago</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                  <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Viral Post</p>
                    <p className="text-xs text-gray-600">Post reached 15K+ views</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center text-white">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Engagement Champion</p>
                    <p className="text-xs text-gray-600">5%+ engagement rate</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Performing Content */}
          <div className="bg-white rounded-lg border border-gray-200 mb-6">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900">Top Performing Content</h3>
                <button
                  onClick={() => router.push('/creator/analytics')}
                  className="text-blue-700 hover:underline font-semibold"
                >
                  View All Analytics →
                </button>
              </div>
            </div>

            <div className="divide-y divide-gray-200">
              {content.map(item => (
                <div key={item.id} className="p-6 hover:bg-gray-50 transition">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${getContentTypeColor(item.type)}`}>
                          {getContentIcon(item.type)} {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                        </span>
                        <span className="text-sm text-gray-600">
                          {new Date(item.publishedDate).toLocaleDateString()}
                        </span>
                      </div>
                      <h4 className="text-lg font-bold text-gray-900 mb-3">{item.title}</h4>
                      
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Views</p>
                          <p className="text-lg font-bold text-gray-900 flex items-center gap-1">
                            <Eye className="w-4 h-4 text-gray-400" />
                            {formatNumber(item.views)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Likes</p>
                          <p className="text-lg font-bold text-gray-900 flex items-center gap-1">
                            <ThumbsUp className="w-4 h-4 text-gray-400" />
                            {formatNumber(item.likes)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Comments</p>
                          <p className="text-lg font-bold text-gray-900 flex items-center gap-1">
                            <MessageSquare className="w-4 h-4 text-gray-400" />
                            {formatNumber(item.comments)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Shares</p>
                          <p className="text-lg font-bold text-gray-900 flex items-center gap-1">
                            <Share2 className="w-4 h-4 text-gray-400" />
                            {formatNumber(item.shares)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Engagement</p>
                          <p className="text-lg font-bold text-green-700">
                            {item.engagementRate}%
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg text-sm font-semibold hover:bg-gray-50 transition">
                      View Details
                    </button>
                    <button className="px-4 py-2 border border-gray-300 text-gray-900 rounded-lg text-sm font-semibold hover:bg-gray-50 transition flex items-center gap-1">
                      <Download className="w-4 h-4" />
                      Export Data
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button
              onClick={() => router.push('/posts/compose')}
              className="bg-white rounded-lg border border-gray-200 p-6 text-left hover:shadow-lg transition"
            >
              <MessageSquare className="w-8 h-8 text-blue-700 mb-3" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Create Post</h3>
              <p className="text-sm text-gray-600">Share your thoughts with your network</p>
            </button>

            <button
              onClick={() => router.push('/creator/analytics')}
              className="bg-white rounded-lg border border-gray-200 p-6 text-left hover:shadow-lg transition"
            >
              <BarChart3 className="w-8 h-8 text-purple-700 mb-3" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">View Analytics</h3>
              <p className="text-sm text-gray-600">Deep dive into your content performance</p>
            </button>

            <button
              onClick={() => router.push('/creator/tools')}
              className="bg-white rounded-lg border border-gray-200 p-6 text-left hover:shadow-lg transition"
            >
              <Settings className="w-8 h-8 text-green-700 mb-3" />
              <h3 className="text-lg font-bold text-gray-900 mb-2">Creator Tools</h3>
              <p className="text-sm text-gray-600">Explore tools to grow your audience</p>
            </button>
          </div>
        </main>
      </div>
    </div>
  )
}
