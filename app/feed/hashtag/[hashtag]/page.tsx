'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import PostCard from '@/app/components/PostCard'
import type { Post } from '@/app/types/feed'

export default function HashtagPage({ params }: { params: Promise<{ hashtag: string }> }) {
  const [hashtag, setHashtag] = useState('')
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const fetchPosts = useCallback(async (tag: string, pageNum = 1) => {
    try {
      // Search posts with this hashtag
      const res = await fetch(
        `/api/feed?hashtag=${encodeURIComponent(tag)}&page=${pageNum}`
      )

      if (!res.ok) throw new Error('Failed to fetch posts')

      const data = await res.json()
      const nextPosts = data.posts || []
      setPosts((prev) => (pageNum === 1 ? nextPosts : [...prev, ...nextPosts]))
      setHasMore(nextPosts.length === 20)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch posts')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    params.then(({ hashtag }) => {
      const decodedHashtag = decodeURIComponent(hashtag).toLowerCase()
      setHashtag(decodedHashtag)
      setPage(1)
      fetchPosts(decodedHashtag, 1)
    })
  }, [params, fetchPosts])

  const loadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchPosts(hashtag, nextPage)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600">Loading posts...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg p-6">
            <p className="text-red-600">{error}</p>
            <Link href="/feed">
              <button className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                Back to feed
              </button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <Link href="/feed">
          <button className="mb-4 text-blue-600 hover:text-blue-800 font-medium">← Back to feed</button>
        </Link>

        {/* Header */}
        <div className="bg-white rounded-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900">
            #{hashtag}
          </h1>
          <p className="text-gray-600 mt-2">
            {posts.length} {posts.length === 1 ? 'post' : 'posts'}
          </p>
        </div>

        {/* Posts */}
        {posts.length === 0 ? (
          <div className="bg-white rounded-lg p-6 text-center text-gray-600">
            No posts found with this hashtag.
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className="flex justify-center mt-6">
                <button
                  onClick={loadMore}
                  className="px-6 py-2 bg-gray-300 text-gray-900 rounded hover:bg-gray-400 font-medium"
                >
                  Load more posts
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
