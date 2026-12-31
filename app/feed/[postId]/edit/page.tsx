'use client'

export const dynamic = 'force-dynamic'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useRef, useCallback } from 'react'
import Link from 'next/link'
import type { Post, Hashtag } from '@/app/types/feed'

export default function EditPostPage({ params }: { params: Promise<{ postId: string }> }) {
  const router = useRouter()
  const { data: session } = useSession()
  const [post, setPost] = useState<Post | null>(null)
  const [content, setContent] = useState('')
  const [hashtags, setHashtags] = useState<string[]>([])
  const [suggestedHashtags, setSuggestedHashtags] = useState<Hashtag[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [showHashtagSuggestions, setShowHashtagSuggestions] = useState(false)
  const [postId, setPostId] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const fetchPost = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/feed/${id}`)
      if (!res.ok) throw new Error('Post not found')

      const data = await res.json()

      // Check authorization
      if (data.author.id !== session?.user?.id) {
        throw new Error('You can only edit your own posts')
      }

      setPost(data)
      setContent(data.content)
      setHashtags(data.hashtags?.map((h: Hashtag) => h.name) || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch post')
    } finally {
      setIsLoading(false)
    }
  }, [session?.user?.id])

  useEffect(() => {
    params.then(({ postId }) => {
      setPostId(postId)
      fetchPost(postId)
    })
  }, [params, fetchPost])

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
    }
  }, [session, router])

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setContent(value)

    // Auto-expand textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 500) + 'px'
    }

    // Handle hashtag suggestions
    const lastWord = value.split(/\s/).pop() || ''
    if (lastWord.startsWith('#') && lastWord.length > 1) {
      const query = lastWord.slice(1)
      fetchHashtagSuggestions(query)
      setShowHashtagSuggestions(true)
    } else {
      setShowHashtagSuggestions(false)
    }
  }

  const fetchHashtagSuggestions = async (query: string) => {
    try {
      const res = await fetch(`/api/feed/hashtags/search?q=${encodeURIComponent(query)}`)
      if (res.ok) {
        const data = await res.json()
        setSuggestedHashtags(data.hashtags || [])
      }
    } catch (error) {
      console.error('Failed to fetch hashtag suggestions:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!content.trim()) {
      setError('Post cannot be empty')
      return
    }

    if (content.length > 5000) {
      setError('Post is too long (max 5000 characters)')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const res = await fetch(`/api/feed/${postId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: content.trim()
        })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to update post')
      }

      // Redirect to post detail page
      router.push(`/feed/${postId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update post')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-600">Loading post...</p>
      </div>
    )
  }

  if (error && !post) {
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

  if (!post) return null

  return (
    <div className="min-h-screen bg-gray-100 py-8">
        <div className="max-w-2xl mx-auto">
        {/* Back Button */}
        <Link href={`/feed/${postId}`}>
          <button className="mb-4 text-blue-600 hover:text-blue-800 font-medium">← Back to post</button>
        </Link>

        {/* Edit Form */}
        <div className="bg-white rounded-lg p-6 shadow">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Post</h1>

          <form onSubmit={handleSubmit}>
            {/* Error Message */}
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-800">
                {error}
              </div>
            )}
            {/* Content */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-900 mb-2">Post content</label>
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={handleContentChange}
                  placeholder="Edit your post..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  style={{ minHeight: '150px' }}
                />

                {/* Hashtag Suggestions */}
                {showHashtagSuggestions && suggestedHashtags.length > 0 && (
                  <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-gray-300 rounded-lg shadow-lg z-10">
                    {suggestedHashtags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => {
                          // Replace the last word with selected hashtag
                          const words = content.split(/\s/)
                          words[words.length - 1] = `#${tag.name}`
                          setContent(words.join(' '))
                          setShowHashtagSuggestions(false)
                        }}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b last:border-0"
                      >
                        <span className="font-semibold">#{tag.name}</span>
                        <span className="text-xs text-gray-600 ml-2">({tag.usageCount} posts)</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Character Counter */}
              <div className="mt-2 text-sm text-gray-600">
                {content.length} / 5000 characters
                {content.length > 4500 && (
                  <span className="text-red-600 ml-2">⚠️ Getting close to limit</span>
                )}
              </div>
            </div>

            {/* Hashtags Display */}
            {hashtags.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-900 mb-2">Tags in this post</p>
                <div className="flex flex-wrap gap-2">
                  {hashtags.map((tag) => (
                    <span key={tag} className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {/* Submit Buttons */}
            <div className="flex gap-3 justify-end">
              <Link href={`/feed/${postId}`}>
                <button type="button" className="px-6 py-2 bg-gray-200 text-gray-900 rounded hover:bg-gray-300 font-medium">
                  Cancel
                </button>
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* Tips */}
        <div className="mt-6 bg-blue-50 rounded-lg p-4 border border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">💡 Tips for great posts</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>✓ Start with a hook to grab attention</li>
            <li>✓ Keep paragraphs short and scannable</li>
            <li>✓ Use hashtags to increase discoverability</li>
            <li>✓ Share insights or ask questions to encourage engagement</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
