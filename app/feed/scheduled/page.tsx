'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarClock, Clock3, Trash2, Send } from 'lucide-react'

interface ScheduledPost {
  id: string
  content: string
  visibility: string
  scheduledFor: string
  status: string
  createdAt: string
}

function formatDateKey(value: string) {
  const date = new Date(value)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function ScheduledPostsPage() {
  const [posts, setPosts] = useState<ScheduledPost[]>([])
  const [loading, setLoading] = useState(true)

  const loadPosts = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/posts/scheduled?status=SCHEDULED')
      const data = await response.json()
      setPosts(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to load scheduled posts:', error)
      setPosts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadPosts()
  }, [])

  const grouped = useMemo(() => {
    return posts.reduce<Record<string, ScheduledPost[]>>((acc, post) => {
      const key = formatDateKey(post.scheduledFor)
      if (!acc[key]) acc[key] = []
      acc[key].push(post)
      return acc
    }, {})
  }, [posts])

  const handleDelete = async (postId: string) => {
    try {
      const response = await fetch(`/api/posts/scheduled/${postId}`, { method: 'DELETE' })
      if (response.ok) {
        setPosts((prev) => prev.filter((post) => post.id !== postId))
      }
    } catch (error) {
      console.error('Failed to delete scheduled post:', error)
    }
  }

  const handlePublishNow = async (postId: string) => {
    try {
      const response = await fetch(`/api/posts/scheduled/${postId}/publish`, { method: 'POST' })
      if (response.ok) {
        setPosts((prev) => prev.filter((post) => post.id !== postId))
      }
    } catch (error) {
      console.error('Failed to publish scheduled post:', error)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg border border-gray-200 p-5 mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Scheduled Posts</h1>
            <p className="text-sm text-gray-600 mt-1">Manage upcoming posts in your calendar queue.</p>
          </div>
          <Link href="/feed" className="text-sm font-semibold text-blue-700 hover:text-blue-800">
            Back to Feed
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-gray-600">Loading scheduled posts...</div>
        ) : posts.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
            <CalendarClock className="w-10 h-10 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-700 font-medium">No scheduled posts</p>
            <p className="text-sm text-gray-500 mt-1">Create one from the feed composer using “Schedule post”.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(grouped).map(([day, dayPosts]) => (
              <section key={day} className="bg-white rounded-lg border border-gray-200 p-4">
                <h2 className="text-sm font-semibold text-gray-800 mb-3">{day}</h2>
                <div className="space-y-3">
                  {dayPosts
                    .sort((a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime())
                    .map((post) => (
                      <article key={post.id} className="border border-gray-100 rounded-lg p-3">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="inline-flex items-center gap-1 text-xs text-gray-600">
                            <Clock3 className="w-3.5 h-3.5" />
                            {formatTime(post.scheduledFor)}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handlePublishNow(post.id)}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-full bg-blue-600 text-white hover:bg-blue-700"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Publish now
                            </button>
                            <button
                              onClick={() => handleDelete(post.id)}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-gray-900 whitespace-pre-wrap">{post.content}</p>
                      </article>
                    ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
