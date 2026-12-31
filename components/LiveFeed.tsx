'use client'

import { useEffect, useState } from 'react'
import { useFeed } from '@/hooks/useSocket'

interface Post {
  id: string
  content: string
  authorId: string
  authorName: string
  timestamp: Date
  likes: number
  comments: number
  reactions: Map<string, number>
}

export function LiveFeed() {
  const { subscribeFeedUpdates, createPost, addReaction } = useFeed()
  const [posts, setPosts] = useState<Post[]>([])
  const [newPostContent, setNewPostContent] = useState('')

  // Subscribe to feed updates
  useEffect(() => {
    const unsubscribe = subscribeFeedUpdates((update: any) => {
      if (update.type === 'post:created') {
        setPosts((prev) => [update.post, ...prev])
      } else if (update.type === 'post:reaction') {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === update.postId
              ? {
                  ...p,
                  reactions: new Map([
                    ...Array.from(p.reactions),
                    [update.reactionType, (p.reactions.get(update.reactionType) || 0) + 1],
                  ]),
                }
              : p
          )
        )
      }
    })

    return unsubscribe
  }, [subscribeFeedUpdates])

  // Handle creating new post
  const handleCreatePost = () => {
    if (newPostContent.trim()) {
      createPost({
        content: newPostContent,
        authorId: 'current-user', // Replace with actual user ID
        authorName: 'Current User', // Replace with actual user name
        timestamp: new Date(),
      })
      setNewPostContent('')
    }
  }

  // Handle reaction
  const handleReaction = (postId: string, reactionType: string) => {
    addReaction(postId, 'current-user', reactionType)
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      {/* New Post Box */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-bold mb-4">What's on your mind?</h2>
        <textarea
          value={newPostContent}
          onChange={(e) => setNewPostContent(e.target.value)}
          placeholder="Share something with your network..."
          className="w-full p-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          rows={4}
        />
        <div className="mt-4 flex gap-2">
          <button
            onClick={handleCreatePost}
            disabled={!newPostContent.trim()}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Post
          </button>
          <button className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors">
            Cancel
          </button>
        </div>
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>No posts yet. Be the first to share!</p>
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="bg-white rounded-lg shadow p-6">
              {/* Post Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                  {post.authorName.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="font-semibold">{post.authorName}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(post.timestamp).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Post Content */}
              <p className="text-gray-800 mb-4">{post.content}</p>

              {/* Post Stats */}
              <div className="flex gap-6 text-sm text-gray-600 mb-4 py-2 border-t border-b">
                <span>{post.likes} Likes</span>
                <span>{post.comments} Comments</span>
              </div>

              {/* Post Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => handleReaction(post.id, 'like')}
                  className="flex-1 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  👍 Like ({post.reactions.get('like') || 0})
                </button>
                <button className="flex-1 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-2">
                  💬 Comment
                </button>
                <button className="flex-1 px-4 py-2 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-2">
                  ↗️ Share
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
