'use client'

import React from 'react'
import { TrendingUp, Zap, Users, BookOpen } from 'lucide-react'
import type { FeedActivity } from '@/lib/feed-utils'

export interface ActivityFeedItem extends FeedActivity {
  actorName: string
  actorAvatar?: string,
  actionDescription: string
  targetUrl?: string
}

interface ActivityFeedProps {
  activities: ActivityFeedItem[]
  onViewActivity?: (activityId: string) => void
  loading?: boolean
}

export function ActivityFeed({
  activities,
  onViewActivity,
  loading = false
}: ActivityFeedProps) {
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <TrendingUp className="w-4 h-4" />
      case 'share':
        return <Users className="w-4 h-4" />
      case 'comment':
        return <BookOpen className="w-4 h-4" />
      case 'connection':
        return <Zap className="w-4 h-4" />
      case 'milestone':
        return <TrendingUp className="w-4 h-4" />
      default:
        return <TrendingUp className="w-4 h-4" />
    }
  }

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'like':
        return 'text-red-600 bg-red-50'
      case 'share':
        return 'text-green-600 bg-green-50'
      case 'comment':
        return 'text-blue-600 bg-blue-50'
      case 'connection':
        return 'text-purple-600 bg-purple-50'
      case 'milestone':
        return 'text-yellow-600 bg-yellow-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  const getTimeString = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    const seconds = Math.floor(diff / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (seconds < 60) return 'just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-6">
        <TrendingUp className="w-5 h-5 text-gray-900" />
        <h2 className="text-xl font-semibold text-gray-900">Network Activity</h2>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading activity...</div>
      ) : activities.length === 0 ? (
        <div className="text-center py-8 text-gray-500">No recent activity</div>
      ) : (
        <div className="space-y-4">
          {activities.map(activity => (
            <div
              key={activity.id}
              onClick={() => onViewActivity?.(activity.id)}
              className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
            >
              <div className={`p-2 rounded-full ${getActivityColor(activity.type)}`}>
                {getActivityIcon(activity.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-medium text-gray-900">{activity.actorName}</span>
                  <span className="text-sm text-gray-600">{activity.actionDescription}</span>
                </div>

                {activity.targetUrl && (
                  <p className="text-sm text-gray-500 mt-1 truncate">
                    {activity.targetUrl}
                  </p>
                )}

                <p className="text-xs text-gray-500 mt-1">
                  {getTimeString(activity.timestamp)}
                </p>
              </div>

              <div className="flex-shrink-0 text-xs text-gray-400">
                {activity.type === 'like' && '❤️'} {activity.type === 'share' && '📤'} {activity.type === 'comment' && '💬'} {activity.type === 'connection' && '✨'} {activity.type === 'milestone' && '🏆'}
              </div>
            </div>
          ))}
        </div>
      )}
      {activities.length > 0 && (
        <div className="mt-4 text-center">
          <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
            View all activity
          </button>
        </div>
      )}
    </div>
  )
}
