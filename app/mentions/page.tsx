'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AtSign } from 'lucide-react'

interface MentionItem {
  id: string
  contentType: string
  postId?: string | null
  commentId?: string | null
  createdAt: string
  user?: {
    id: string
    name: string | null
    image: string | null
  } | null
}

export default function MentionsPage() {
  const [mentions, setMentions] = useState<MentionItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadMentions = async () => {
      setLoading(true)
      try {
        const response = await fetch('/api/mentions?page=1&limit=50')
        const data = await response.json()
        setMentions(data.data || [])
      } catch (error) {
        console.error('Failed to load mentions:', error)
        setMentions([])
      } finally {
        setLoading(false)
      }
    }

    void loadMentions()
  }, [])

  return (
    <div className="min-h-screen bg-[#f3f2ef] py-6">
      <div className="max-w-3xl mx-auto px-4">
        <header className="bg-white rounded-lg border border-gray-200 p-5 mb-4">
          <h1 className="text-xl font-semibold text-gray-900 inline-flex items-center gap-2">
            <AtSign className="w-5 h-5" />
            Mentions
          </h1>
          <p className="text-sm text-gray-600 mt-1">People who mentioned you across posts and comments.</p>
        </header>

        {loading ? (
          <div className="bg-white rounded-lg border border-gray-200 p-6 text-gray-600">Loading mentions...</div>
        ) : mentions.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-6 text-gray-600">No mentions yet.</div>
        ) : (
          <div className="space-y-3">
            {mentions.map((mention) => (
              <article key={mention.id} className="bg-white rounded-lg border border-gray-200 p-4">
                <p className="text-sm text-gray-900">
                  <span className="font-semibold">{mention.user?.name || 'Someone'}</span> mentioned you in a{' '}
                  <span className="capitalize">{mention.contentType.toLowerCase()}</span>.
                </p>
                <p className="text-xs text-gray-500 mt-1">{new Date(mention.createdAt).toLocaleString()}</p>
                <div className="mt-2">
                  {mention.postId ? (
                    <Link href={`/feed/${mention.postId}`} className="text-sm text-blue-700 hover:text-blue-800 font-semibold">
                      View context
                    </Link>
                  ) : (
                    <span className="text-sm text-gray-500">Context unavailable</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
