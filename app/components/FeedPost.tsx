'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { Heart, MessageCircle, Share2, MoreVertical } from 'lucide-react'
import { Post, getTimeSincePost } from '@/lib/feed-utils'

interface FeedPostProps {
  post: Post
  onLike?: (postId: string) => void
  onComment?: (postId: string) => void
  onShare?: (postId: string) => void
  onDelete?: (postId: string) => void
}

export default function FeedPost({
  post,
  onLike,
  onComment,
  onShare,
  onDelete
}: FeedPostProps) {
  const [liked, setLiked] = useState(post.liked || false)
  const [likeCount, setLikeCount] = useState(post.likeCount)

  const handleLike = () => {
    setLiked(!liked)
    setLikeCount(liked ? likeCount - 1 : likeCount + 1)
    onLike?.(post.id)
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">,
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex gap-3 flex-1">
          <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">,
            {post.author.image ? (
              <Image
                src={post.author.image}
                alt={post.author.name}
                width={40}
                height={40}
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 font-semibold text-sm">,
                {post.author.name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{post.author.name}</h3>
            <p className="text-xs text-gray-600">{post.author.headline}</p>
            <p className="text-xs text-gray-500">{getTimeSincePost(post.createdAt)}</p>
          </div>
        </div>
        <button className="p-2 text-gray-500 hover:text-gray-700 rounded hover:bg-gray-100">
          <MoreVertical size={16} />
        </button>
      </div>

      {/* Content */}
      <p className="text-gray-900 mb-3">{post.content}</p>

      {/* Image */}, {post.image && (
        <div className="relative w-full h-64 mb-3 rounded-lg overflow-hidden bg-gray-200">
          <Image
            src={post.image}
            alt="Post content"
            fill
            className="object-cover"
          />
        </div>
      )}, {/* Stats */}
      <div className="flex items-center justify-between text-xs text-gray-600 mb-3 pb-3 border-b border-gray-200">
        <span>{likeCount} likes</span>
        <span>{post.commentCount} comments</span>
        <span>{post.shareCount} shares</span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleLike}
          className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm rounded hover:bg-gray-50 ${
            liked ? 'text-red-600' : 'text-gray-600 hover:text-red-600'
          }`}
        >
          <Heart size={16} className={liked ? 'fill-current' : ''} />
          Like
        </button>
        <button
          onClick={() => onComment?.(post.id)}
          className="flex-1 flex items-center justify-center gap-2 py-2 text-sm text-gray-600 hover:text-blue-600 rounded hover:bg-gray-50"
        >
          <MessageCircle size={16} />
          Comment
        </button>
        <button
          onClick={() => onShare?.(post.id)}
          className="flex-1 flex items-center justify-center gap-2 py-2 text-sm text-gray-600 hover:text-green-600 rounded hover:bg-gray-50"
        >
          <Share2 size={16} />
          Share
        </button>
      </div>
    </div>
  )
}
