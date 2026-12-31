'use client'

import { useSession } from 'next-auth/react'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import type { PostCardProps } from '@/app/types/feed'

export default function PostCard({ post, onDelete }: PostCardProps) {
  const { data: session } = useSession()
  const [showComments, setShowComments] = useState(false)
  const [userReaction, setUserReaction] = useState(post.userReaction)
  const [isReacting, setIsReacting] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const reactionTypes = ['LIKE', 'CELEBRATE', 'SUPPORT', 'INSIGHTFUL', 'CURIOUS']
  const reactionEmojis: Record<string, string> = {
    LIKE: '👍',
    CELEBRATE: '🎉',
    SUPPORT: '❤️',
    INSIGHTFUL: '💡',
    CURIOUS: '🤔'
  }

  const handleReaction = async (type: string) => {
    setIsReacting(true)
    try {
      const res = await fetch(`/api/feed/${post.id}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type })
      })

      if (res.ok) {
        const data = await res.json()
        setUserReaction(data.reaction ? type : null)
      }
    } catch (error) {
      console.error('Reaction error:', error)
    } finally {
      setIsReacting(false)
    }
  }
  const handleDelete = async () => {
    setIsDeleting(true)

    try {
      const res = await fetch(`/api/feed/${post.id}`, {
        method: 'DELETE'
      })

      if (res.ok) {
        onDelete?.(post.id)
      }
    } catch (error) {
      console.error('Delete error:', error)
    } finally {
      setIsDeleting(false)
      setShowDeleteModal(false)
    }
  }

  const isAuthor = session?.user?.id === post.author.id

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 mb-4 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-start gap-3 flex-1">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm">,
            {post.author.name?.charAt(0) || 'U'}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Link href={`/profile/${post.author.id}`}>
                <p className="font-semibold text-gray-900 hover:underline">{post.author.name}</p>
              </Link>
            </div>
            <p className="text-xs text-gray-500">,
              {new Date(post.createdAt).toLocaleDateString()} at{' '}, {new Date(post.createdAt).toLocaleTimeString()}
            </p>
          </div>
        </div>

        {isAuthor && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 hover:bg-gray-100 rounded-full text-gray-600"
            >
              ⋯
            </button>,
            {showMenu && (
              <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded shadow-lg z-10">
                <Link href={`/feed/${post.id}/edit`}>
                  <button className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">
                    Edit
                  </button>
                </Link>
                <button
                  onClick={() => {
                    setShowMenu(false)
                    setShowDeleteModal(true)
                  }}
                  className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-red-600"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="mb-4">
        <p className="text-gray-900 whitespace-pre-wrap break-words">{post.content}</p>

        {/* Hashtags */}, {post.hashtags && post.hashtags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">,
            {post.hashtags.map((tag) => (
              <Link key={tag.name} href={`/feed/hashtag/${tag.name}`}>
                <span className="text-blue-600 hover:text-blue-800 text-sm">#{tag.name}</span>
              </Link>
            ))}
          </div>
        )}, {/* Media */}, {post.media && post.media.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2">,
            {post.media.map((m) => (
              <div key={m.url} className="relative bg-gray-100 rounded overflow-hidden">,
                {m.contentType?.startsWith('image') ? (
                  <Image
                    src={m.url}
                    alt="Post media"
                    width={800}
                    height={400}
                    className="w-full h-64 object-cover"
                  />
                ) : m.contentType?.startsWith('video') ? (
                  <video
                    src={m.url}
                    controls
                    className="w-full h-64 object-cover"
                  />
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="text-xs text-gray-500 mb-4 pb-4 border-b border-gray-100">
        <span>{post._count?.reactions || 0} reactions</span>
        <span className="mx-2">·</span>
        <span>{post._count?.comments || 0} comments</span>
        <span className="mx-2">·</span>
        <span>{post._count?.shares || 0} shares</span>
        <span className="mx-2">·</span>
        <span>{post.viewCount || 0} views</span>
      </div>

      {/* Reaction Buttons */}
      <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-100">
        <div className="relative group flex-1">
          <button
            className="w-full py-2 flex items-center justify-center gap-2 text-gray-600 hover:bg-gray-50 rounded"
          >,
            {userReaction ? reactionEmojis[userReaction] : '👍'} React
          </button>

          {/* Reaction Picker */}
          <div className="hidden group-hover:flex absolute left-0 bottom-full mb-2 bg-white border border-gray-200 rounded shadow-lg p-2 gap-1 flex-wrap z-10">,
            {reactionTypes.map((type) => (
              <button
                key={type}
                onClick={() => handleReaction(type)}
                disabled={isReacting}
                className="p-2 hover:bg-gray-100 rounded text-2xl"
                title={type}
              >,
                {reactionEmojis[type]}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex-1 py-2 flex items-center justify-center gap-2 text-gray-600 hover:bg-gray-50 rounded"
        >
          💬 Comment
        </button>

        <button
          onClick={async () => {
            await fetch(`/api/feed/${post.id}/share`, {
              method: 'POST'
            })
          }}
          className="flex-1 py-2 flex items-center justify-center gap-2 text-gray-600 hover:bg-gray-50 rounded"
        >
          ↗️ Share
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="bg-gray-50 rounded p-4">
          <h4 className="font-semibold text-gray-900 mb-4">Comments</h4>
          <Link href={`/feed/${post.id}`}>
            <button className="w-full py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors">
              View all comments
            </button>
          </Link>
        </div>
      )}

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete post"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to delete this post?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setShowDeleteModal(false)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
