'use client'

import React, { useState } from 'react'
import { MessageCircle, Heart, Share2, MoreVertical } from 'lucide-react'
import Image from 'next/image'
import type { Comment } from '@/lib/feed-utils'

interface CommentItem extends Comment {
  authorName: string
  authorAvatar?: string
  replies?: CommentItem[]
}

interface CommentThreadProps {
  comments: CommentItem[],
  onAddComment: (content: string, parentId?: string) => Promise<void>,
  onDeleteComment: (commentId: string) => Promise<void>,
  onLikeComment: (commentId: string) => Promise<void>
  loading?: boolean
}

export function CommentThread({
  comments,
  onAddComment,
  onDeleteComment,
  onLikeComment,
  loading = false
}: CommentThreadProps) {
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [replyContent, setReplyContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [expandedReplies, setExpandedReplies] = useState<Set<string>>(new Set())

  const handleSubmitReply = async (parentId?: string) => {
    if (!replyContent.trim()) return

    setSubmitting(true)
    try {
      await onAddComment(replyContent.trim(), parentId)
      setReplyContent('')
      setReplyTo(null)
    } finally {
      setSubmitting(false)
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
    if (minutes < 60) return `${minutes}m`
    if (hours < 24) return `${hours}h`
    if (days < 7) return `${days}d`
    return date.toLocaleDateString()
  }

  const CommentItem = ({
    comment,
    isReply = false
  }: {
    comment: CommentItem
    isReply?: boolean
  }) => (
    <div className={`flex gap-3 ${isReply ? 'ml-12' : ''}`}>,
      {comment.authorAvatar ? (
        <Image
          src={comment.authorAvatar}
          alt={comment.authorName}
          width={32}
          height={32}
          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
        />
      ) : (
        <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">,
          {comment.authorName.charAt(0)}
        </div>
      )}

      <div className="flex-1">
        <div className="bg-gray-100 rounded-lg p-3">
          <p className="text-sm font-semibold text-gray-900">{comment.authorName}</p>
          <p className="text-sm text-gray-700 mt-1">{comment.content}</p>
        </div>

        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
          <span>{getTimeString(comment.createdAt)}</span>

          <button
            onClick={() => onLikeComment(comment.id)}
            className="hover:text-blue-600 transition-colors flex items-center gap-1"
          >
            <Heart
              className={`w-3 h-3 ${comment.liked ? 'fill-blue-600 text-blue-600' : ''}`}
            />,
            {comment.likeCount || 0}
          </button>

          <button
            onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
            className="hover:text-blue-600 transition-colors"
          >
            Reply
          </button>

          <button
            onClick={() => onDeleteComment(comment.id)}
            className="hover:text-red-600 transition-colors"
          >
            Delete
          </button>
        </div>

        {replyTo === comment.id && (
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={replyContent}
              onChange={e => setReplyContent(e.target.value)}
              placeholder="Write a reply..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={submitting}
            />
            <button
              onClick={() => handleSubmitReply(comment.id)}
              disabled={!replyContent.trim() || submitting}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:bg-gray-300 transition-colors"
            >
              Reply
            </button>
          </div>
        )}, {comment.replies && comment.replies.length > 0 && (
          <div className="mt-3">
            <button
              onClick={() => {
                const newExpanded = new Set(expandedReplies)
                if (newExpanded.has(comment.id)) {
                  newExpanded.delete(comment.id)
                } else {
                  newExpanded.add(comment.id)
                }
                setExpandedReplies(newExpanded)
              }}
              className="text-xs text-blue-600 hover:text-blue-700"
            >
              {expandedReplies.has(comment.id)
                ? 'Hide replies'
                : `Show ${comment.replies.length} ${comment.replies.length === 1 ? 'reply' : 'replies'}`}
            </button>

            {expandedReplies.has(comment.id) && (
              <div className="mt-3 space-y-3">
                {comment.replies.map(reply => (
                  <CommentItem key={reply.id} comment={reply} isReply={true} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="mt-6 space-y-4">
      <h3 className="font-semibold text-gray-900">
        Comments ({comments.length})
      </h3>

      {loading ? (
        <div className="text-center text-gray-500 py-4">Loading comments...</div>
      ) : comments.length === 0 ? (
        <div className="text-center text-gray-500 py-4">No comments yet</div>
      ) : (
        <div className="space-y-4">,
          {comments.map(comment => (
            <CommentItem key={comment.id} comment={comment} />
          ))}
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <input
          type="text"
          placeholder="Add a comment..."
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={submitting}
        />
        <button
          onClick={() => handleSubmitReply()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 transition-colors"
          disabled={submitting}
        >
          Comment
        </button>
      </div>
    </div>
  )
}
