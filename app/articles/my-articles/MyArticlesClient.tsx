'use client'

import { useState, useEffect } from 'react'
import { FileText, Plus, TrendingUp, Clock, Eye, Bookmark, Search } from 'lucide-react'
import Link from 'next/link'

interface Article {
  id: string,
  title: string,
  excerpt: string
  coverImage?: string,
  author: {
    id: string,
    name: string,
    headline: string
  },
  publishedAt: Date,
  readTime: number,
  views: number,
  likes: number,
  isSaved: boolean
}

export function MyArticlesClient() {
  const [articles, setArticles] = useState<Article[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'trending' | 'recent'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchArticles()
  }, [filter])

  const fetchArticles = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Mock data
      const mockArticles: Article[] = [
        {
          id: '1',
          title: 'The Future of AI in Software Development',
          excerpt: 'Exploring how artificial intelligence is transforming the way we build software, from code generation to automated testing and deployment.',
          author: {
            id: 'user1',
            name: 'Sarah Chen',
            headline: 'Product Lead at Vercel'
          },
          publishedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          readTime: 8,
          views: 1245,
          likes: 89,
          isSaved: false
        }, {
          id: '2',
          title: 'Building Scalable React Applications',
          excerpt: 'Best practices and patterns for creating React applications that can grow with your business needs. Learn about state management, code splitting, and performance optimization.',
          author: {
            id: 'user2',
            name: 'Marcus Johnson',
            headline: 'Engineering Manager at Google'
          },
          publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          readTime: 12,
          views: 2890,
          likes: 156,
          isSaved: true
        }, {
          id: '3',
          title: 'Design Systems: A Comprehensive Guide',
          excerpt: 'Everything you need to know about creating and maintaining a design system that works for your organization.',
          author: {
            id: 'user3',
            name: 'Emily Rodriguez',
            headline: 'UX Lead | Design Systems Architect'
          },
          publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          readTime: 15,
          views: 3456,
          likes: 203,
          isSaved: false
        }, {
          id: '4',
          title: 'Data Science for Product Managers',
          excerpt: 'How product managers can leverage data science to make better decisions and drive product strategy.',
          author: {
            id: 'user4',
            name: 'David Park',
            headline: 'Data Science Lead at Meta'
          },
          publishedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          readTime: 10,
          views: 1876,
          likes: 124,
          isSaved: false
        }, {
          id: '5',
          title: 'Remote Work: The New Normal',
          excerpt: 'Strategies for building and managing successful remote teams in the post-pandemic world.',
          author: {
            id: 'user5',
            name: 'Jessica Lee',
            headline: 'Product Manager at Stripe'
          },
          publishedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
          readTime: 7,
          views: 987,
          likes: 67,
          isSaved: true
        }
      ]

      setArticles(mockArticles)
    } catch (error) {
      console.error('Failed to fetch articles:', error)
    } finally {
      setLoading(false)
    }
  }
  const handleSaveToggle = (id: string) => {
    setArticles(articles.map(a =>
      a.id === id ? { ...a, isSaved: !a.isSaved } : a
    ))
  }

  const filteredArticles = articles
    .filter(a =>
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (filter === 'trending') return b.views - a.views
      if (filter === 'recent') return b.publishedAt.getTime() - a.publishedAt.getTime()
      return 0
    })

  const stats = {
    total: articles.length,
    saved: articles.filter(a => a.isSaved).length,
    views: articles.reduce((sum, a) => sum + a.views, 0)
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Articles</h1>
          <p className="text-gray-600">Discover insights from industry leaders</p>
        </div>
        <Link href="/articles/create">
          <button className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Write Article
          </button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-600">Total Articles</p>
            <FileText className="w-5 h-5 text-blue-700" />
          </div>
          <p className="text-4xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-600">Saved</p>
            <Bookmark className="w-5 h-5 text-green-700" />
          </div>
          <p className="text-4xl font-bold text-gray-900">{stats.saved}</p>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold text-gray-600">Total Views</p>
            <Eye className="w-5 h-5 text-purple-700" />
          </div>
          <p className="text-4xl font-bold text-gray-900">{(stats.views / 1000).toFixed(1)}K</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-3">
            {(['all', 'trending', 'recent'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full font-semibold transition flex items-center gap-2 ${
                  filter === f
                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                    : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                }`}
              >
                {f === 'trending' && <TrendingUp className="w-4 h-4" />}
                {f === 'recent' && <Clock className="w-4 h-4" />}
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <Link href="/articles/featured">
            <button className="text-blue-700 hover:underline font-semibold">
              View Featured →
            </button>
          </Link>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles..."
            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Articles List */}
      {filteredArticles.length > 0 ? (
        <div className="space-y-4">
          {filteredArticles.map(article => (
            <div
              key={article.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
            >
              <div className="flex gap-6">
                {/* Content */}
                <div className="flex-1">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                      {article.author.name.charAt(0)}
                    </div>
                    <div>
                      <Link href={`/profiles/${article.author.id}`}>
                        <h4 className="font-bold text-gray-900 hover:text-blue-700 transition">
                          {article.author.name}
                        </h4>
                      </Link>
                      <p className="text-xs text-gray-600">{article.author.headline}</p>
                    </div>
                  </div>

                  <Link href={`/articles/${article.id}`}>
                    <h2 className="text-2xl font-bold text-gray-900 hover:text-blue-700 transition mb-2">
                      {article.title}
                    </h2>
                  </Link>
                  <p className="text-gray-700 mb-4 line-clamp-2">{article.excerpt}</p>

                  <div className="flex items-center gap-6 text-xs text-gray-500">
                    <span>{Math.floor((Date.now() - article.publishedAt.getTime()) / (1000 * 60 * 60 * 24))} days ago</span>
                    <span>{article.readTime} min read</span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {article.views.toLocaleString()} views
                    </span>
                    <span>{article.likes} likes</span>
                  </div>
                </div>

                {/* Bookmark */}
                <div>
                  <button
                    onClick={() => handleSaveToggle(article.id)}
                    className={`p-2 rounded-lg transition ${
                      article.isSaved
                        ? 'text-blue-700 bg-blue-100'
                        : 'text-gray-400 hover:text-blue-700 hover:bg-gray-100'
                    }`}
                  >
                    <Bookmark className={`w-5 h-5 ${article.isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 font-medium mb-2">No articles found</p>
          <p className="text-sm text-gray-500">Try adjusting your search or filters</p>
        </div>
      )}
    </main>
  )
}
