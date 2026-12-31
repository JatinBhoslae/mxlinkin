'use client'

export const dynamic = 'force-dynamic'

import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export default function CreatePostPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [charCount, setCharCount] = useState(0)
  const [suggestions, setSuggestions] = useState<string[]>([])

  useEffect(() => {
    if (!session) {
      router.push('/auth/signin')
    }
  }, [session, router])

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value
    setContent(text)
    setCharCount(text.length)

    // Extract hashtags for suggestions
    const hashtagMatch = text.match(/#\w*/g)
    if (hashtagMatch && hashtagMatch.length > 0) {
      const lastHashtag = hashtagMatch[hashtagMatch.length - 1]
      if (lastHashtag.length > 1) {
        // Could fetch trending hashtags here
        setSuggestions(['#startup', '#tech', '#hiring', '#learning'])
      } else {
        setSuggestions([])
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!content.trim()) {
      setError('Post content cannot be empty')
      return
    }

    if (content.length > 5000) {
      setError('Post exceeds 5000 characters')
      return
    }

    setIsSubmitting(true)

    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content,
          visibility: 'PUBLIC'
        })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to create post')
      }

      // Clear form
      setContent('')
      setCharCount(0)
      setSuggestions([])

      // Show success message
      router.push('/feed')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create post')
    } finally {
      setIsSubmitting(false)
    }
  }
  const autoExpand = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    e.target.style.height = 'auto'
    e.target.style.height = Math.max(120, e.target.scrollHeight) + 'px'
  }

  if (!session) return null

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">,
              {session.user?.name?.charAt(0) || 'U'}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{session.user?.name}</p>
              <p className="text-sm text-gray-500">Share your thoughts with your network</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-4 relative">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => {
                  handleContentChange(e)
                  autoExpand(e)
                }}
                placeholder="What's on your mind?"
                className="w-full min-h-32 p-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />

              {suggestions.length > 0 && (
                <div className="absolute bottom-full left-4 mb-2 bg-gray-50 border border-gray-200 rounded shadow-md z-10">
                  {suggestions.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setContent(content + ' ' + tag)
                        setSuggestions([])
                      }}
                      className="block w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-gray-700"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-4 flex justify-between items-center text-sm">
              <span className="text-gray-500">,
                {charCount} / 5000 characters
              </span>,
              {charCount > 4500 && (
                <span className="text-orange-600 font-medium">Approaching limit</span>
              )}
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">,
                {error}
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <Link href="/feed">
                <button
                  type="button"
                  className="px-6 py-2 bg-gray-200 text-gray-900 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                >
                  Cancel
                </button>
              </Link>
              <button
                type="submit"
                disabled={isSubmitting || !content.trim()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >,
                {isSubmitting ? 'Posting...' : 'Post'}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Tips for better posts:</h3>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>• Use #hashtags to increase reach</li>
              <li>• Include relevant links or articles</li>
              <li>• Be authentic and professional</li>
              <li>• Engage with others&apos; comments</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
