'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { 
  Users, Clock, MessageSquare, Heart, TrendingUp, Award,
  Calendar, Eye, Activity
} from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface StreamAnalytics {
  id: string
  streamId: string
  streamType: string
  totalViewers: number
  peakViewers: number
  totalChatMessages: number
  totalReactions: number
  averageWatchTime: number
  totalWatchTime: number
  createdAt: string
  updatedAt: string
}

interface ViewerSession {
  id: string
  userId: string
  joinedAt: string
  leftAt: string | null
  watchTime: number
  chatMessages: number
  reactions: number
  isActive: boolean
  engagementScore: number
  viewer: {
    id: string
    name: string | null
    image: string | null
  }
}

interface StreamAnalyticsDashboardProps {
  streamId: string
  streamType: 'event' | 'course'
}

export default function StreamAnalyticsDashboard({ streamId, streamType }: StreamAnalyticsDashboardProps) {
  const { data: session } = useSession()
  const [analytics, setAnalytics] = useState<StreamAnalytics | null>(null)
  const [sessions, setSessions] = useState<ViewerSession[]>([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState<'overview' | 'viewers'>('overview')

  useEffect(() => {
    fetchAnalytics()
    // Refresh analytics every 30 seconds for live updates
    const interval = setInterval(fetchAnalytics, 30000)
    return () => clearInterval(interval)
  }, [streamId])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/analytics/streams/${streamId}`)
      if (response.ok) {
        const data = await response.json()
        setAnalytics(data.analytics)
        setSessions(data.sessions)
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDuration = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hrs > 0) {
      return `${hrs}h ${mins}m`
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`
    }
    return `${secs}s`
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getEngagementColor = (score: number): string => {
    if (score >= 80) return 'text-green-400'
    if (score >= 50) return 'text-blue-400'
    if (score >= 30) return 'text-yellow-400'
    return 'text-gray-400'
  }

  const getEngagementLabel = (score: number): string => {
    if (score >= 80) return 'Highly Engaged'
    if (score >= 50) return 'Engaged'
    if (score >= 30) return 'Moderately Engaged'
    return 'Low Engagement'
  }

  if (!session) {
    return (
      <div className="bg-gray-800/50 rounded-lg p-8 text-center">
        <p className="text-gray-400">Please sign in to view analytics</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="bg-gray-800/50 rounded-lg p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-700 rounded w-1/2"></div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="bg-gray-800/50 rounded-lg p-8 text-center">
        <Activity className="w-16 h-16 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400 mb-2">No analytics available yet</p>
        <p className="text-sm text-gray-500">Analytics will appear once the stream starts</p>
      </div>
    )
  }

  const engagementRate = analytics.totalViewers > 0
    ? ((analytics.totalChatMessages + analytics.totalReactions) / analytics.totalViewers).toFixed(1)
    : '0'

  return (
    <div className="bg-gray-800/50 rounded-lg p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-700 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-blue-400" />
            Stream Analytics
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Real-time insights for {streamType} stream
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant={viewMode === 'overview' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('overview')}
          >
            Overview
          </Button>
          <Button
            variant={viewMode === 'viewers' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('viewers')}
          >
            Viewers ({sessions.length})
          </Button>
        </div>
      </div>

      {viewMode === 'overview' ? (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <Users className="w-4 h-4" />
                <span>Total Viewers</span>
              </div>
              <p className="text-3xl font-bold text-white">{analytics.totalViewers}</p>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <Eye className="w-4 h-4" />
                <span>Peak Viewers</span>
              </div>
              <p className="text-3xl font-bold text-blue-400">{analytics.peakViewers}</p>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <Clock className="w-4 h-4" />
                <span>Avg Watch Time</span>
              </div>
              <p className="text-3xl font-bold text-green-400">
                {formatDuration(analytics.averageWatchTime)}
              </p>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <Activity className="w-4 h-4" />
                <span>Engagement</span>
              </div>
              <p className="text-3xl font-bold text-purple-400">{engagementRate}</p>
              <p className="text-xs text-gray-500">actions/viewer</p>
            </div>
          </div>

          {/* Engagement Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-3">
                <MessageSquare className="w-4 h-4" />
                <span>Chat Activity</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-white">Total Messages</span>
                  <span className="text-2xl font-bold text-blue-400">
                    {analytics.totalChatMessages}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Messages per Viewer</span>
                  <span className="text-gray-300">
                    {(analytics.totalChatMessages / Math.max(analytics.totalViewers, 1)).toFixed(1)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-3">
                <Heart className="w-4 h-4" />
                <span>Reactions</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-white">Total Reactions</span>
                  <span className="text-2xl font-bold text-pink-400">
                    {analytics.totalReactions}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">Reactions per Viewer</span>
                  <span className="text-gray-300">
                    {(analytics.totalReactions / Math.max(analytics.totalViewers, 1)).toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Total Watch Time */}
          <div className="bg-gray-900/50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
              <Clock className="w-4 h-4" />
              <span>Total Watch Time</span>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatDuration(analytics.totalWatchTime)}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              Sum of all viewer watch times
            </p>
          </div>
        </>
      ) : (
        <>
          {/* Viewers List */}
          <div className="space-y-3">
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No viewers yet</p>
              </div>
            ) : (
              sessions
                .sort((a, b) => b.engagementScore - a.engagementScore)
                .map((session) => (
                  <div
                    key={session.id}
                    className="bg-gray-900/50 rounded-lg p-4 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      {session.viewer.image ? (
                        <img
                          src={session.viewer.image}
                          alt={session.viewer.name || 'User'}
                          className="w-10 h-10 rounded-full"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                          <Users size={20} className="text-gray-400" />
                        </div>
                      )}
                      
                      <div>
                        <p className="text-white font-medium">
                          {session.viewer.name || 'Anonymous'}
                        </p>
                        <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDuration(session.watchTime)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {session.chatMessages}
                          </span>
                          <span className="flex items-center gap-1">
                            <Heart className="w-3 h-3" />
                            {session.reactions}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={`flex items-center gap-1 text-sm font-medium ${getEngagementColor(session.engagementScore)}`}>
                        <Award className="w-4 h-4" />
                        <span>{session.engagementScore}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {getEngagementLabel(session.engagementScore)}
                      </p>
                    </div>
                  </div>
                ))
            )}
          </div>
        </>
      )}
    </div>
  )
}
