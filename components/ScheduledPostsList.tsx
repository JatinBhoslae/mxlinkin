'use client'

import { useEffect, useState } from 'react'
import { Calendar, Trash2, Edit2, CheckCircle2, AlertCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'

interface ScheduledPost {
  id: string
  content: string
  visibility: string
  scheduledFor: string
  status: 'SCHEDULED' | 'PUBLISHED' | 'FAILED'
  createdAt: string
  media?: string[]
  hashtags?: string[]
}

interface ScheduledPostsListProps {
  posts: ScheduledPost[]
  onDelete?: (postId: string) => Promise<void>
  onReschedule?: (postId: string, newDate: Date) => Promise<void>
  isLoading?: boolean
}

export function ScheduledPostsList({
  posts,
  onDelete,
  onReschedule,
  isLoading = false,
}: ScheduledPostsListProps) {
  const { showToast } = useToast()
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())
  const [rescheduleId, setRescheduleId] = useState<string | null>(null)

  const handleDelete = async (postId: string) => {
    if (!onDelete) return

    setDeletingIds((prev) => new Set([...prev, postId]))

    try {
      await onDelete(postId)
      showToast('Post deleted successfully', 'success')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to delete post', 'error')
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev)
        next.delete(postId)
        return next
      })
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
      case 'FAILED':
        return <AlertCircle className="h-5 w-5 text-red-600" />
      case 'SCHEDULED':
      default:
        return <Clock className="h-5 w-5 text-blue-600" />
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return 'Published'
      case 'FAILED':
        return 'Failed'
      case 'SCHEDULED':
      default:
        return 'Scheduled'
    }
  }

  const formatScheduledTime = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = date.getTime() - now.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

    const formatted = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    })

    const time = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })

    let relative = ''
    if (diffDays > 0) {
      relative = `in ${diffDays} day${diffDays !== 1 ? 's' : ''}`
    } else if (diffDays === 0) {
      relative = 'today'
    }

    return {
      formatted: `${formatted} at ${time}`,
      relative,
      isPast: diffDays < 0,
    }
  }

  if (posts.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-600 font-medium">No scheduled posts yet</p>
        <p className="text-sm text-gray-500">Create one to see it appear here</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => {
        const timing = formatScheduledTime(post.scheduledFor)

        return (
          <div
            key={post.id}
            className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                {getStatusIcon(post.status)}
                <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-1 rounded">
                  {getStatusLabel(post.status)}
                </span>
                {post.visibility !== 'PUBLIC' && (
                  <span className="text-xs font-medium text-gray-700 bg-yellow-100 px-2 py-1 rounded">
                    {post.visibility}
                  </span>
                )}
              </div>

              {post.status === 'SCHEDULED' && (
                <div className="flex gap-2">
                  {onReschedule && (
                    <Button
                      onClick={() => setRescheduleId(post.id)}
                      variant="outline"
                      className="text-xs h-8"
                    >
                      <Edit2 className="h-3 w-3 mr-1" />
                      Reschedule
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      onClick={() => handleDelete(post.id)}
                      disabled={deletingIds.has(post.id)}
                      variant="outline"
                      className="text-xs h-8 text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Delete
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Content Preview */}
            <div className="mb-3">
              <p className="text-sm text-gray-900 line-clamp-2">{post.content}</p>
              {post.media && post.media.length > 0 && (
                <p className="text-xs text-gray-500 mt-2">📎 {post.media.length} attachment(s)</p>
              )}
              {post.hashtags && post.hashtags.length > 0 && (
                <p className="text-xs text-blue-600 mt-2">
                  {(post.hashtags as string[]).slice(0, 3).map((tag) => `#${tag}`).join(' ')}
                  {post.hashtags.length > 3 && ` +${post.hashtags.length - 3}`}
                </p>
              )}
            </div>

            {/* Footer - Timing */}
            <div className="text-xs text-gray-600 pt-3 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{timing.formatted}</p>
                  {timing.relative && !timing.isPast && (
                    <p className="text-gray-500">({timing.relative})</p>
                  )}
                </div>
                {post.status === 'PUBLISHED' && (
                  <p className="text-green-600 font-medium">✓ Published</p>
                )}
                {post.status === 'FAILED' && (
                  <p className="text-red-600 font-medium">✗ Failed</p>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
