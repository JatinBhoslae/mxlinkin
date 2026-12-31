'use client'

import { useState, useEffect } from 'react'
import { MessageSquare, ThumbsUp, CheckCircle, Send, Loader } from 'lucide-react'

interface Discussion {
  id: string
  courseId: string
  userId: string
  title: string
  content: string
  isPinned: boolean
  isClosed: boolean
  viewCount: number
  replyCount: number
  createdAt: string
  updatedAt: string
  user: {
    id: string
    name: string
    image?: string
  }
}

interface Reply {
  id: string
  discussionId: string
  userId: string
  content: string
  isBestAnswer: boolean
  upvotes: number
  createdAt: string
  user: {
    id: string
    name: string
    image?: string
  }
}

export function DiscussionForumUI({ courseId }: { courseId: string }) {
  const [discussions, setDiscussions] = useState<Discussion[]>([])
  const [selectedDiscussion, setSelectedDiscussion] = useState<Discussion | null>(null)
  const [replies, setReplies] = useState<Reply[]>([])
  const [loading, setLoading] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [newDiscussion, setNewDiscussion] = useState({ title: '', content: '' })
  const [newReply, setNewReply] = useState('')

  // Fetch discussions
  const fetchDiscussions = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/learning/courses/${courseId}/discussions`)
      if (!response.ok) throw new Error('Failed to fetch discussions')
      const data = await response.json()
      setDiscussions(data.discussions || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Fetch replies for a discussion
  const fetchReplies = async (discussionId: string) => {
    try {
      const response = await fetch(`/api/learning/courses/${courseId}/discussions/${discussionId}/replies`)
      if (!response.ok) throw new Error('Failed to fetch replies')
      const data = await response.json()
      setReplies(data.replies || [])
    } catch (err) {
      console.error(err)
    }
  }

  // Create discussion
  const createDiscussion = async () => {
    if (!newDiscussion.title || !newDiscussion.content) {
      alert('Title and content required')
      return
    }

    try {
      setLoading(true)
      const response = await fetch(`/api/learning/courses/${courseId}/discussions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDiscussion),
      })

      if (!response.ok) throw new Error('Failed to create discussion')

      await fetchDiscussions()
      setNewDiscussion({ title: '', content: '' })
      setIsCreating(false)
    } catch (err) {
      alert('Failed to create discussion')
    } finally {
      setLoading(false)
    }
  }

  // Post reply
  const postReply = async () => {
    if (!newReply || !selectedDiscussion) return

    try {
      setLoading(true)
      const response = await fetch(`/api/learning/courses/${courseId}/discussions/${selectedDiscussion.id}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newReply }),
      })

      if (!response.ok) throw new Error('Failed to post reply')

      await fetchReplies(selectedDiscussion.id)
      setNewReply('')
    } catch (err) {
      alert('Failed to post reply')
    } finally {
      setLoading(false)
    }
  }

  // Mark as best answer
  const markBestAnswer = async (replyId: string) => {
    if (!selectedDiscussion) return

    try {
      const response = await fetch(`/api/learning/courses/${courseId}/discussions/${selectedDiscussion.id}/replies/${replyId}/best-answer`, {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to mark best answer')

      await fetchReplies(selectedDiscussion.id)
    } catch (err) {
      alert('Failed to mark best answer')
    }
  }

  // Upvote reply
  const upvoteReply = async (replyId: string) => {
    if (!selectedDiscussion) return

    try {
      const response = await fetch(`/api/learning/courses/${courseId}/discussions/${selectedDiscussion.id}/replies/${replyId}/upvote`, {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to upvote')

      await fetchReplies(selectedDiscussion.id)
    } catch (err) {
      alert('Failed to upvote')
    }
  }

  useEffect(() => {
    fetchDiscussions()
  }, [courseId])

  useEffect(() => {
    if (selectedDiscussion) {
      fetchReplies(selectedDiscussion.id)
    }
  }, [selectedDiscussion])

  if (loading && discussions.length === 0) {
    return <div className="text-center py-8">Loading discussions...</div>
  }

  return (
    <div className="grid grid-cols-3 gap-4 h-[600px]">
      {/* Discussion List */}
      <div className="col-span-1 border-r border-gray-200 overflow-y-auto">
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={() => setIsCreating(!isCreating)}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            + New Discussion
          </button>
        </div>

        {isCreating && (
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <input
              type="text"
              placeholder="Discussion title"
              value={newDiscussion.title}
              onChange={(e) => setNewDiscussion({ ...newDiscussion, title: e.target.value })}
              className="w-full px-3 py-2 mb-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <textarea
              placeholder="What would you like to discuss?"
              value={newDiscussion.content}
              onChange={(e) => setNewDiscussion({ ...newDiscussion, content: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 mb-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <button
                onClick={createDiscussion}
                disabled={loading}
                className="flex-1 px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create'}
              </button>
              <button
                onClick={() => setIsCreating(false)}
                className="flex-1 px-3 py-1 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="divide-y divide-gray-200">
          {discussions.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p>No discussions yet</p>
            </div>
          ) : (
            discussions.map((discussion) => (
              <button
                key={discussion.id}
                onClick={() => setSelectedDiscussion(discussion)}
                className={`w-full text-left p-4 hover:bg-gray-50 transition-colors ${
                  selectedDiscussion?.id === discussion.id ? 'bg-blue-50' : ''
                }`}
              >
                <div className="flex items-start gap-2 mb-2">
                  {discussion.isPinned && (
                    <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded font-semibold">
                      PINNED
                    </span>
                  )}
                  {discussion.isClosed && (
                    <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded font-semibold">
                      CLOSED
                    </span>
                  )}
                </div>
                <p className="font-semibold text-gray-900 line-clamp-2">{discussion.title}</p>
                <p className="text-xs text-gray-600 mt-1">
                  by {discussion.user.name} • {discussion.replyCount} replies • {discussion.viewCount} views
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Discussion Detail */}
      <div className="col-span-2 flex flex-col">
        {!selectedDiscussion ? (
          <div className="flex items-center justify-center h-full text-gray-600">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p>Select a discussion to view details</p>
            </div>
          </div>
        ) : (
          <>
            {/* Discussion Header */}
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedDiscussion.title}</h2>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                {selectedDiscussion.user.image && (
                  <img
                    src={selectedDiscussion.user.image}
                    alt={selectedDiscussion.user.name}
                    className="h-8 w-8 rounded-full"
                  />
                )}
                <span className="font-semibold">{selectedDiscussion.user.name}</span>
                <span>•</span>
                <span>{new Date(selectedDiscussion.createdAt).toLocaleString()}</span>
              </div>
              <p className="mt-4 text-gray-800">{selectedDiscussion.content}</p>
            </div>

            {/* Replies */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {replies.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  <p>No replies yet. Be the first to reply!</p>
                </div>
              ) : (
                replies.map((reply) => (
                  <div
                    key={reply.id}
                    className={`border rounded-lg p-4 ${
                      reply.isBestAnswer ? 'border-green-500 bg-green-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        {reply.user.image && (
                          <img
                            src={reply.user.image}
                            alt={reply.user.name}
                            className="h-8 w-8 rounded-full"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-gray-900">{reply.user.name}</p>
                          <p className="text-xs text-gray-600">{new Date(reply.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                      {reply.isBestAnswer && (
                        <span className="flex items-center gap-1 text-xs bg-green-600 text-white px-2 py-1 rounded font-semibold">
                          <CheckCircle className="h-3 w-3" />
                          Best Answer
                        </span>
                      )}
                    </div>

                    <p className="text-gray-800 mb-3">{reply.content}</p>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => upvoteReply(reply.id)}
                        className="flex items-center gap-1 text-sm text-gray-600 hover:text-blue-600"
                      >
                        <ThumbsUp className="h-4 w-4" />
                        {reply.upvotes}
                      </button>
                      {!reply.isBestAnswer && (
                        <button
                          onClick={() => markBestAnswer(reply.id)}
                          className="text-sm text-gray-600 hover:text-green-600 flex items-center gap-1"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Mark as Best
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Reply Input */}
            {!selectedDiscussion.isClosed && (
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex gap-2">
                  <textarea
                    placeholder="Write your reply..."
                    value={newReply}
                    onChange={(e) => setNewReply(e.target.value)}
                    rows={2}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={postReply}
                    disabled={!newReply || loading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                  >
                    {loading ? (
                      <Loader className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Reply
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
