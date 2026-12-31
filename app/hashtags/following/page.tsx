'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Hash, Search, Minus, TrendingUp, Clock, Eye } from 'lucide-react'
import Link from 'next/link'

interface FollowedHashtag {
  id: string
  name: string
  postCount: number
  followerCount: number
  recentPostsCount: number
  lastPostAt: string | null
  trendScore: number
}

export default function FollowingHashtagsPage() {
  const [hashtags, setHashtags] = useState<FollowedHashtag[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'trending'>('recent')

  useEffect(() => {
    fetchFollowedHashtags()
  }, [])

  const fetchFollowedHashtags = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/feed/hashtags')
      const data = await res.json()
      setHashtags(data.hashtags || [])
    } catch (error) {
      console.error('Failed to fetch followed hashtags:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleUnfollow = async (id: string) => {
    const tag = hashtags.find((h) => h.id === id)
    setHashtags(hashtags.filter(h => h.id !== id))
    if (!tag) return

    try {
      await fetch(`/api/feed/hashtags/${encodeURIComponent(tag.name)}/follow`, {
        method: 'DELETE'
      })
    } catch (error) {
      console.error('Failed to unfollow hashtag:', error)
    }
  }

  const filteredHashtags = hashtags
    .filter(h => h.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'recent') {
        const aTime = a.lastPostAt ? new Date(a.lastPostAt).getTime() : 0
        const bTime = b.lastPostAt ? new Date(b.lastPostAt).getTime() : 0
        return bTime - aTime
      }
      if (sortBy === 'trending') return b.trendScore - a.trendScore
      return b.followerCount - a.followerCount
    })

  const getTimeAgo = (date: string | null) => {
    if (!date) return 'No recent posts'
    const hours = Math.floor((new Date().getTime() - new Date(date).getTime()) / (1000 * 60 * 60))
    if (hours < 1) return 'Just now'
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Following Hashtags</h1>
            <p className="text-gray-600">
              {hashtags.length} hashtag{hashtags.length !== 1 ? 's' : ''} you&apos;re following
            </p>
          </div>

          {/* Search & Sort */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search following hashtags..."
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSortBy('recent')}
                  className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                    sortBy === 'recent'
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  Recent
                </button>
                <button
                  onClick={() => setSortBy('trending')}
                  className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                    sortBy === 'trending'
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  Trending
                </button>
                <button
                  onClick={() => setSortBy('popular')}
                  className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                    sortBy === 'popular'
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  Popular
                </button>
              </div>
            </div>
          </div>

          {/* Hashtags List */}
          {filteredHashtags.length > 0 ? (
            <div className="space-y-4">
              {filteredHashtags.map(hashtag => (
                <div
                  key={hashtag.id}
                  className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0">
                        #
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Link href={`/feed/hashtag/${encodeURIComponent(hashtag.name)}`}>
                            <h3 className="text-xl font-bold text-gray-900 hover:text-blue-700 transition">
                              #{hashtag.name}
                            </h3>
                          </Link>
                          {hashtag.trendScore >= 90 && (
                            <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-semibold flex items-center gap-1">
                              <TrendingUp className="w-3 h-3" />
                              Trending
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                          <div>
                            <p className="text-xs text-gray-600 mb-1">Followers</p>
                            <p className="font-bold text-gray-900">
                              {Math.max(0, hashtag.followerCount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600 mb-1">Total Posts</p>
                            <p className="font-bold text-gray-900">
                              {Math.max(0, hashtag.postCount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600 mb-1">Recent Posts</p>
                            <p className="font-bold text-gray-900">{hashtag.recentPostsCount}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600 mb-1">Last Post</p>
                            <p className="font-bold text-gray-900">{getTimeAgo(hashtag.lastPostAt)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleUnfollow(hashtag.id)}
                      className="px-4 py-2 bg-gray-200 text-gray-900 rounded-lg font-semibold hover:bg-gray-300 transition flex items-center gap-2 flex-shrink-0"
                    >
                      <Minus className="w-4 h-4" />
                      Unfollow
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Hash className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 font-medium mb-2">No hashtags found</p>
              <p className="text-sm text-gray-500 mb-4">Try adjusting your search</p>
              <Link href="/hashtags/discover">
                <button className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition">
                  Discover Hashtags
                </button>
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
