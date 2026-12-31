'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Hash, TrendingUp, Users, Plus, Minus, Search } from 'lucide-react'
import Link from 'next/link'

interface Hashtag {
  id: string,
  name: string,
  postCount: number,
  followerCount: number,
  isFollowing: boolean,
  trendScore: number
  description?: string
}

export default function HashtagsPage() {
  const { data: session } = useSession()
  const [hashtags, setHashtags] = useState<Hashtag[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'following' | 'trending'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchHashtags()
  }, [session?.user?.id])

  const fetchHashtags = async () => {
    try {
      setLoading(true)

      const [trendingRes, followingRes] = await Promise.all([
        fetch('/api/feed/hashtags/trending?limit=50'),
        session?.user?.id ? fetch('/api/feed/hashtags') : Promise.resolve(null)
      ])

      const trendingData = await trendingRes.json()
      const followingData = followingRes ? await followingRes.json() : { hashtags: [] }

      const followingIds = new Set(
        (followingData.hashtags || []).map((tag: Hashtag) => tag.id)
      )

      const merged: Hashtag[] = (trendingData || []).map((tag: any) => ({
        id: tag.id,
        name: tag.name,
        postCount: tag.postCount ?? tag.usageCount ?? 0,
        followerCount: tag.followerCount ?? 0,
        isFollowing: tag.isFollowing || followingIds.has(tag.id),
        trendScore: tag.trendScore ?? 0,
        description: tag.description
      }))

      setHashtags(merged)
    } catch (error) {
      console.error('Failed to fetch hashtags:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleFollow = async (id: string, name: string, isFollowing: boolean) => {
    if (!session?.user?.id) {
      return
    }

    setHashtags((prev) =>
      prev.map((h) =>
        h.id === id
          ? {
              ...h,
              isFollowing: !isFollowing,
              followerCount: isFollowing ? Math.max(0, h.followerCount - 1) : h.followerCount + 1
            }
          : h
      )
    )

    try {
      await fetch(`/api/feed/hashtags/${encodeURIComponent(name)}/follow`, {
        method: isFollowing ? 'DELETE' : 'POST'
      })
    } catch (error) {
      console.error('Failed to update follow status:', error)
    }
  }

  const filteredHashtags = hashtags
    .filter(h => {
      if (filter === 'following') return h.isFollowing
      if (filter === 'trending') return h.trendScore >= 90
      return true
    })
    .filter(h => h.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      if (filter === 'trending') return b.trendScore - a.trendScore
      return b.followerCount - a.followerCount
    })

  const stats = {
    total: hashtags.length,
    following: hashtags.filter(h => h.isFollowing).length,
    trending: hashtags.filter(h => h.trendScore >= 90).length
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
            <div className="grid md:grid-cols-2 gap-4">
              {[...Array(8)].map((_, i) => (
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Hashtags</h1>
            <p className="text-gray-600">Discover and follow trending topics</p>
          </div>

          {/* Stats */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-gray-600">Total Hashtags</p>
                <Hash className="w-5 h-5 text-blue-700" />
              </div>
              <p className="text-4xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-gray-600">Following</p>
                <Users className="w-5 h-5 text-green-700" />
              </div>
              <p className="text-4xl font-bold text-gray-900">{stats.following}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-gray-600">Trending</p>
                <TrendingUp className="w-5 h-5 text-purple-700" />
              </div>
              <p className="text-4xl font-bold text-gray-900">{stats.trending}</p>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex gap-3 mb-4">
              {(['all', 'following', 'trending'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-full font-semibold transition ${
                    filter === f
                      ? 'bg-blue-700 hover:bg-blue-800 text-white'
                      : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hashtags..."
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Hashtags Grid */}, {filteredHashtags.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredHashtags.map(hashtag => (
                <div
                  key={hashtag.id}
                  className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                        #
                      </div>
                      <div>
                        <Link href={`/feed/hashtag/${encodeURIComponent(hashtag.name)}`}>
                          <h3 className="font-bold text-gray-900 hover:text-blue-700 transition">
                            #{hashtag.name}
                          </h3>
                        </Link>
                        <p className="text-xs text-gray-600">
                          {Math.max(0, hashtag.followerCount)} followers
                        </p>
                      </div>
                    </div>
                    {hashtag.trendScore >= 90 && (
                      <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-semibold flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        Trending
                      </span>
                    )}
                  </div>

                  {hashtag.description && (
                    <p className="text-sm text-gray-700 mb-4 line-clamp-2">
                      {hashtag.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                    <p className="text-sm text-gray-600">
                      {Math.max(0, hashtag.postCount)} posts
                    </p>
                    <button
                      onClick={() => handleToggleFollow(hashtag.id, hashtag.name, hashtag.isFollowing)}
                      className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                        hashtag.isFollowing
                          ? 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                          : 'bg-blue-700 hover:bg-blue-800 text-white'
                      }`}
                    >
                      {hashtag.isFollowing ? (
                        <>
                          <Minus className="w-4 h-4" />
                          Following
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          Follow
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Hash className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 font-medium mb-2">No hashtags found</p>
              <p className="text-sm text-gray-500">Try adjusting your search or filters</p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
