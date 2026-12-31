'use client'

export const dynamic = 'force-dynamic'

// QA remediation: saved items retrieval and removal.
import { useState, useEffect } from 'react'
import { Header } from '@/components/Header'
import { Bookmark, FileText, Briefcase, Users, Video, Trash2, Search, BookmarkCheck } from 'lucide-react'
import Link from 'next/link'

interface SavedItem {
  id: string,
  postId?: string,
  jobId?: string,
  type: 'post' | 'article' | 'job' | 'event' | 'video' | 'profile',
  title: string
  description?: string
  author?: {
    name: string,
    avatar: string
  },
  savedAt: string,
  url: string
  thumbnail?: string
}

export default function SavedItemsPage() {
  const [items, setItems] = useState<SavedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'posts' | 'articles' | 'jobs' | 'events' | 'videos'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchSavedItems()
  }, [])

  // QA remediation (fetchSavedItems): saved items retrieval and removal.
  const fetchSavedItems = async () => {
    try {
      setLoading(true)
      const [response, jobsResponse] = await Promise.all([fetch('/api/saved-posts'), fetch('/api/jobs/saved?limit=100')])
      
      if (!response.ok) {
        console.error('Failed to fetch saved items')
        return
      }

      const data = await response.json()
      const savedPosts = data.savedPosts || data
      
      // Map SavedPost API response to SavedItem format
      const mappedItems: SavedItem[] = savedPosts.map((saved: any) => ({
        id: saved.id,
        postId: saved.post.id,
        type: 'post' as const,
        title: saved.post.content.substring(0, 100),
        description: saved.post.content.substring(0, 200),
        author: {
          name: saved.post.author.name || 'Unknown',
          avatar: saved.post.author.image || 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'
        },
        savedAt: saved.savedAt,
        url: `/feed/${saved.post.id}`,
        thumbnail: saved.post.image
      }))

      const jobsData = jobsResponse.ok ? await jobsResponse.json() : { jobs: [] }
      const jobs: SavedItem[] = (jobsData.jobs || []).map((job: any) => ({ id: `job:${job.id}`, jobId: job.id, type: 'job', title: job.title, description: [job.company, job.location].filter(Boolean).join(' · '), savedAt: job.savedAt, url: `/jobs/${job.id}` }))
      setItems([...mappedItems, ...jobs])
    } catch (error) {
      console.error('Failed to fetch saved items:', error)
    } finally {
      setLoading(false)
    }
  }

  // QA remediation (handleRemove): saved items retrieval and removal.
  const handleRemove = async (id: string) => {
    try {
      const item = items.find(i => i.id === id)
      if (!item) return
      if (item.jobId) {
        const res = await fetch(`/api/jobs/${item.jobId}/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ save: false }) })
        if (!res.ok) throw new Error('Could not unsave job')
        setItems(prev => prev.filter(i => i.id !== id)); return
      }
      if (!item.postId) return

      // Optimistic update
      setItems(items.filter(i => i.id !== id))

      // Call API to unsave
      const response = await fetch('/api/saved-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: item.postId }),
      })

      if (!response.ok) {
        // Revert on error
        setItems([...items])
      }
    } catch (error) {
      console.error('Failed to remove saved item:', error)
      // Revert on error by refetching
      fetchSavedItems()
    }
  }

  const filteredItems = items.filter(item => {
    const matchesFilter = filter === 'all' || 
      (filter === 'posts' && item.type === 'post') ||
      (filter === 'articles' && item.type === 'article') ||
      (filter === 'jobs' && item.type === 'job') ||
      (filter === 'events' && item.type === 'event') ||
      (filter === 'videos' && item.type === 'video')

    const matchesSearch = searchQuery === '' ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchQuery.toLowerCase())

    return matchesFilter && matchesSearch
  })

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'article': return <FileText className="w-5 h-5" />
      case 'job': return <Briefcase className="w-5 h-5" />
      case 'event': return <Users className="w-5 h-5" />
      case 'video': return <Video className="w-5 h-5" />
      default: return <Bookmark className="w-5 h-5" />
    }
  }

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'article': return 'bg-blue-100 text-blue-700'
      case 'job': return 'bg-green-100 text-green-700'
      case 'event': return 'bg-purple-100 text-purple-700'
      case 'video': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getTimeAgo = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    return `${diffDays}d ago`
  }

  const countByType = (type: string) => items.filter(i => i.type === type).length

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        <Header />
        <main className="max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-2/3 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-full"></div>
              </div>
            ))}
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <main className="max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
            <BookmarkCheck className="w-8 h-8 text-blue-700 fill-current" />
            Saved Items
          </h1>
          <p className="text-gray-600">Your bookmarked content all in one place</p>
        </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-sm text-gray-600 mb-1">Total</p>
              <p className="text-2xl font-bold text-gray-900">{items.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-sm text-gray-600 mb-1">Posts</p>
              <p className="text-2xl font-bold text-gray-900">{countByType('post')}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-sm text-gray-600 mb-1">Articles</p>
              <p className="text-2xl font-bold text-gray-900">{countByType('article')}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-sm text-gray-600 mb-1">Jobs</p>
              <p className="text-2xl font-bold text-gray-900">{countByType('job')}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-sm text-gray-600 mb-1">Events</p>
              <p className="text-2xl font-bold text-gray-900">{countByType('event')}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <p className="text-sm text-gray-600 mb-1">Videos</p>
              <p className="text-2xl font-bold text-gray-900">{countByType('video')}</p>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex gap-3 mb-4 flex-wrap">
              {(['all', 'posts', 'articles', 'jobs', 'events', 'videos'] as const).map(f => (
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
                placeholder="Search saved items..."
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Saved Items */}
          {filteredItems.length > 0 ? (
            <div className="space-y-4">
              {filteredItems.map(item => (
                <div
                  key={item.id}
                  className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                >
                  <div className="flex gap-4">
                    {item.thumbnail && (
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-40 h-24 object-cover rounded-lg flex-shrink-0"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${getTypeBadgeColor(item.type)}`}>
                              {getTypeIcon(item.type)} {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                            </span>
                            <span className="text-sm text-gray-600">Saved {getTimeAgo(item.savedAt)}</span>
                          </div>
                          <Link href={item.url}>
                            <h3 className="text-xl font-bold text-gray-900 hover:text-blue-700 mb-2 transition">
                              {item.title}
                            </h3>
                          </Link>
                          {item.description && (
                            <p className="text-gray-700 mb-3">{item.description}</p>
                          )}
                          {item.author && (
                            <div className="flex items-center gap-2">
                              <img src={item.author.avatar} alt={item.author.name} className="w-6 h-6 rounded-full" />
                              <span className="text-sm text-gray-600">{item.author.name}</span>
                            </div>
                          )}
                        </div>
                        <button
                          onClick={() => handleRemove(item.id)}
                          className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition flex-shrink-0"
                          title="Remove"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Bookmark className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 font-medium mb-2">No saved items found</p>
              <p className="text-sm text-gray-500">Try adjusting your search or filters</p>
            </div>
          )}
        </main>
    </div>
  )
}
