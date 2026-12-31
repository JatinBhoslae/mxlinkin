'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { TrendingUp, Search } from 'lucide-react'
import { PlatformAppShell } from '@/components/PlatformAppShell'

interface Hashtag {
  id: string
  name: string
  postCount?: number
  usageCount?: number
  trending?: boolean
}

export default function HashtagsPage() {
  const [hashtags, setHashtags] = useState<Hashtag[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Hashtag[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    fetchTrendingHashtags()
  }, [])

  const fetchTrendingHashtags = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/feed/hashtags/trending?limit=50')
      const data = await res.json()
      setHashtags(data || [])
    } catch (error) {
      console.error('Failed to fetch trending hashtags:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleSearch = async (query: string) => {
    setSearchQuery(query)

    if (!query.trim()) {
      setSearchResults([])
      setSearching(false)
      return
    }

    try {
      setSearching(true)
      const res = await fetch(
        `/api/feed/hashtags/search?q=${encodeURIComponent(query)}`
      )
      const data = await res.json()
      setSearchResults(data.hashtags || [])
    } catch (error) {
      console.error('Failed to search hashtags:', error)
    } finally {
      setSearching(false)
    }
  }
  const displayHashtags = searching ? searchResults : hashtags

  return (
    <PlatformAppShell>
      <div className="max-w-[1128px] mx-auto px-0 py-2">
        <h1 className="text-2xl font-semibold text-gray-900 mb-6">
          Trending Topics
        </h1>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search hashtags..."
              value={searchQuery}
              onChange={e => handleSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>
        </div>

        {/* Hashtag Grid */}
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading hashtags...</p>
          </div>
        ) : displayHashtags.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <p className="text-gray-500">
              {searching ? 'No hashtags found' : 'No trending hashtags yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayHashtags.map(hashtag => (
              <Link
                key={hashtag.id}
                href={`/feed/hashtag/${encodeURIComponent(hashtag.name)}`}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-sm transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-blue-700">
                      #{hashtag.name}
                    </h3>
                    {(hashtag.postCount ?? hashtag.usageCount) !== undefined && (
                      <p className="text-sm text-gray-600 mt-2">
                        {hashtag.postCount ?? hashtag.usageCount} posts
                      </p>
                    )}
                  </div>
                  {hashtag.trending && (
                    <div className="ml-4 p-2 bg-red-100 rounded-full">
                      <TrendingUp size={16} className="text-red-600" />
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Tips Section */}
        <div className="mt-12 bg-blue-50 rounded-lg p-6 border border-blue-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Tips for Using Hashtags
          </h2>
          <ul className="space-y-2 text-gray-700">
            <li>• Use relevant hashtags to increase your post's visibility</li>
            <li>• Follow trending hashtags to stay updated on industry topics</li>
            <li>• Create branded hashtags for company-specific campaigns</li>
            <li>• Combine popular and niche hashtags for better reach</li>
            <li>• Use 3-5 hashtags per post for optimal engagement</li>
          </ul>
        </div>
      </div>
    </PlatformAppShell>
  )
}
