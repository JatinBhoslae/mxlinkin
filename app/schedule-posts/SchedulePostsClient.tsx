'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import Link from 'next/link'

interface ScheduledPost {
  id: string
  content: string
  visibility: string
  scheduledFor: string
  status: string
  createdAt: string
  media?: string[]
  hashtags?: string[]
}

export function SchedulePostsClient() {
  const { data: session } = useSession()
  const { showToast } = useToast()

  // State
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [pendingDeletePostId, setPendingDeletePostId] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<'SCHEDULED' | 'PUBLISHED' | 'ALL'>('SCHEDULED')

  // Form state
  const [formData, setFormData] = useState({
    content: '',
    visibility: 'PUBLIC',
    scheduledFor: '',
    scheduledTime: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch scheduled posts
  useEffect(() => {
    if (session?.user?.id) {
      fetchScheduledPosts()
    }
  }, [session?.user?.id, filterStatus])

  const fetchScheduledPosts = async () => {
    setIsLoadingPosts(true)
    try {
      const status = filterStatus === 'ALL' ? '' : `?status=${filterStatus}`
      const res = await fetch(`/api/posts/scheduled${status}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setScheduledPosts(Array.isArray(data) ? data : data.posts || [])
    } catch (error) {
      showToast('Failed to load scheduled posts', 'error')
    } finally {
      setIsLoadingPosts(false)
    }
  }

  const handleCreatePost = async () => {
    if (!formData.content.trim()) {
      showToast('Please enter post content', 'error')
      return
    }

    if (!formData.scheduledFor || !formData.scheduledTime) {
      showToast('Please select a date and time', 'error')
      return
    }

    setIsSubmitting(true)
    try {
      const scheduledDateTime = new Date(`${formData.scheduledFor}T${formData.scheduledTime}`)

      const res = await fetch('/api/posts/scheduled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: formData.content,
          visibility: formData.visibility,
          scheduledFor: scheduledDateTime.toISOString(),
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Failed to schedule post')
      }

      showToast('Post scheduled successfully!', 'success')
      setShowCreateModal(false)
      setFormData({
        content: '',
        visibility: 'PUBLIC',
        scheduledFor: '',
        scheduledTime: '',
      })
      fetchScheduledPosts()
    } catch (error: any) {
      showToast(error.message || 'Failed to schedule post', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeletePost = async (postId: string) => {
    try {
      const res = await fetch(`/api/posts/scheduled/${postId}`, {
        method: 'DELETE',
      })

      if (!res.ok) throw new Error('Failed to delete')
      showToast('Post deleted', 'success')
      fetchScheduledPosts()
    } catch (error) {
      showToast('Failed to delete post', 'error')
    }
  }

  const handlePublishNow = async (postId: string) => {
    try {
      const res = await fetch(`/api/posts/scheduled/${postId}/publish`, {
        method: 'POST',
      })

      if (!res.ok) throw new Error('Failed to publish')
      showToast('Post published!', 'success')
      fetchScheduledPosts()
    } catch (error) {
      showToast('Failed to publish post', 'error')
    }
  }

  const formatScheduleTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return 'bg-blue-100 text-blue-800'
      case 'PUBLISHED':
        return 'bg-green-100 text-green-800'
      case 'FAILED':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getMinDateTime = () => {
    const now = new Date()
    now.setMinutes(now.getMinutes() + 5)
    return now.toISOString().split('T')[0]
  }

  return (
    <div className="max-w-[1128px] mx-auto px-6 py-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-semibold text-gray-900">Schedule Posts</h1>
          <Link href="/feed" className="text-blue-600 hover:underline text-sm">
            ← Back to Feed
          </Link>
        </div>
        <p className="text-gray-600 text-sm">Plan and schedule your posts for optimal engagement</p>
      </div>

      {/* Create Button */}
      <div className="mb-4">
        <Button
          variant="primary"
          onClick={() => setShowCreateModal(true)}
          className="w-full rounded-full"
        >
          Schedule New Post
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4">
        {(['SCHEDULED', 'PUBLISHED', 'ALL'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-2 rounded-full font-semibold text-sm transition-colors ${
              filterStatus === status
                ? 'bg-blue-700 text-white'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {status === 'SCHEDULED' && 'Upcoming'}
            {status === 'PUBLISHED' && 'Published'}
            {status === 'ALL' && 'All Posts'}
          </button>
        ))}
      </div>

      {/* Posts List */}
      {isLoadingPosts ? (
        <div className="flex justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-600">Loading posts...</p>
          </div>
        </div>
      ) : scheduledPosts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-gray-500 mb-4">
              {filterStatus === 'SCHEDULED'
                ? 'No scheduled posts yet. Create one to get started!'
                : 'No posts found in this category'}
            </p>
            {filterStatus === 'SCHEDULED' && (
              <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                Schedule Your First Post
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {scheduledPosts.map((post) => (
            <Card key={post.id}>
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                          post.status
                        )}`}
                      >
                        {post.status}
                      </span>
                      <span className="text-sm text-gray-500">
                        {formatScheduleTime(post.scheduledFor)}
                      </span>
                    </div>
                    <p className="text-gray-900 mb-3 line-clamp-3">{post.content}</p>
                    {post.hashtags && post.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-3">
                        {post.hashtags.slice(0, 5).map((tag) => (
                          <span key={tag} className="text-blue-600 text-sm">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="text-xs text-gray-500">Visibility: {post.visibility}</div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-4 border-t">
                  {post.status === 'SCHEDULED' && (
                    <>
                      <Button
                        variant="primary"
                        onClick={() => handlePublishNow(post.id)}
                        className="text-sm"
                      >
                        Publish Now
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setPendingDeletePostId(post.id)}
                        className="text-sm text-red-600"
                      >
                        Delete
                      </Button>
                    </>
                  )}
                  {post.status === 'PUBLISHED' && (
                    <Link href={`/feed/${post.id}`} className="text-blue-600 hover:underline text-sm">
                      View Post
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <Modal
          isOpen={showCreateModal}
          onClose={() => {
            setShowCreateModal(false)
            setFormData({
              content: '',
              visibility: 'PUBLIC',
              scheduledFor: '',
              scheduledTime: '',
            })
          }}
        >
          <div className="space-y-4">
            <Textarea
              label="Post Content"
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder="What do you want to share?"
              rows={6}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Visibility
              </label>
              <select
                value={formData.visibility}
                onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="PUBLIC">Public - Everyone can see</option>
                <option value="CONNECTIONS">Connections Only</option>
                <option value="PRIVATE">Private - Only you</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Date"
                type="date"
                value={formData.scheduledFor}
                onChange={(e) => setFormData({ ...formData, scheduledFor: e.target.value })}
                min={getMinDateTime()}
              />

              <Input
                label="Time"
                type="time"
                value={formData.scheduledTime}
                onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
              💡 Tip: Posts are published at the scheduled time. Best times for engagement are typically
              8-10 AM and 5-7 PM on weekdays.
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleCreatePost}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Scheduling...' : 'Schedule Post'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <Modal
        isOpen={!!pendingDeletePostId}
        onClose={() => setPendingDeletePostId(null)}
        title="Delete scheduled post?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This scheduled post will be permanently deleted.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setPendingDeletePostId(null)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            className="bg-red-600 hover:bg-red-700"
            onClick={async () => {
              if (!pendingDeletePostId) return
              const postId = pendingDeletePostId
              setPendingDeletePostId(null)
              await handleDeletePost(postId)
            }}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}
