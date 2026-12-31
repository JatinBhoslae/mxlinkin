'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Star, TrendingUp, Eye, Clock, Bookmark, BookmarkCheck, Search } from 'lucide-react'
import Link from 'next/link'

interface FeaturedArticle {
  id: string,
  title: string,
  excerpt: string,
  author: {
    name: string,
    headline: string,
    avatar: string
  },
  publishedAt: string,
  readTime: number,
  views: number,
  likes: number,
  isSaved: boolean,
  featuredReason: 'trending' | 'editor_pick' | 'top_rated'
}

export function FeaturedArticlesClient() {
  const [articles, setArticles] = useState<FeaturedArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'trending' | 'editor_pick' | 'top_rated'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchArticles()
  }, [])

  const fetchArticles = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1200))

      const mockArticles: FeaturedArticle[] = [
        {
          id: '1',
          title: 'The Future of AI in Software Development',
          excerpt: 'Exploring how artificial intelligence is revolutionizing the way we write code and build applications. From code completion to automated testing, AI is changing everything.',
          author: {
            name: 'Sarah Mitchell',
            headline: 'Principal Engineer at Google',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah'
          },
          publishedAt: '2024-01-15',
          readTime: 12,
          views: 15234,
          likes: 892,
          isSaved: false,
          featuredReason: 'editor_pick'
        }, {
          id: '2',
          title: 'Building Scalable Microservices Architecture',
          excerpt: 'A comprehensive guide to designing and implementing microservices that can handle millions of requests. Learn best practices and common pitfalls to avoid.',
          author: {
            name: 'Michael Chen',
            headline: 'Tech Lead at Amazon',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael'
          },
          publishedAt: '2024-01-14',
          readTime: 18,
          views: 23456,
          likes: 1245,
          isSaved: true,
          featuredReason: 'trending'
        }, {
          id: '3',
          title: 'Design Systems That Scale: A Netflix Perspective',
          excerpt: 'How we built and maintain a design system that serves hundreds of engineers across multiple platforms. Lessons learned from scaling design at Netflix.',
          author: {
            name: 'Jessica Park',
            headline: 'Senior Designer at Netflix',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jessica'
          },
          publishedAt: '2024-01-13',
          readTime: 10,
          views: 18907,
          likes: 1156,
          isSaved: false,
          featuredReason: 'top_rated'
        }, {
          id: '4',
          title: 'TypeScript Best Practices for Large Teams',
          excerpt: 'Essential TypeScript patterns and practices that help large teams maintain code quality and developer productivity. Real examples from production.',
          author: {
            name: 'David Wilson',
            headline: 'Staff Engineer at Microsoft',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=David'
          },
          publishedAt: '2024-01-12',
          readTime: 15,
          views: 21345,
          likes: 1089,
          isSaved: true,
          featuredReason: 'trending'
        }, {
          id: '5',
          title: 'Mastering React Server Components',
          excerpt: 'Deep dive into React Server Components and how they are changing the way we think about data fetching and rendering in modern web applications.',
          author: {
            name: 'Emily Rodriguez',
            headline: 'Frontend Architect at Vercel',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emily'
          },
          publishedAt: '2024-01-11',
          readTime: 20,
          views: 28765,
          likes: 1567,
          isSaved: false,
          featuredReason: 'editor_pick'
        }, {
          id: '6',
          title: 'Product Management in the Age of AI',
          excerpt: 'How AI tools are transforming product management workflows and decision-making processes. Practical tips for PMs to leverage AI effectively.',
          author: {
            name: 'Robert Taylor',
            headline: 'VP of Product at Stripe',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Robert'
          },
          publishedAt: '2024-01-10',
          readTime: 14,
          views: 19876,
          likes: 987,
          isSaved: false,
          featuredReason: 'trending'
        }
      ]

      setArticles(mockArticles)
    } catch (error) {
      console.error('Failed to fetch featured articles:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleSave = (id: string) => {
    setArticles(articles.map(a =>
      a.id === id ? { ...a, isSaved: !a.isSaved } : a
    ))
  }

  const filteredArticles = articles
    .filter(a => filter === 'all' || a.featuredReason === filter)
    .filter(a =>
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.author.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

  const formatViews = (views: number) => {
    if (views >= 1000) return `${(views / 1000).toFixed(1)}K`
    return views.toString()
  }

  const getDaysAgo = (date: string) => {
    const days = Math.floor((new Date().getTime() - new Date(date).getTime()) / (1000 * 60 * 60 * 24))
    return days
  }

  const getFeatureLabel = (reason: string) => {
    switch (reason) {
      case 'trending': return { label: 'Trending', icon: TrendingUp, color: 'red' }
      case 'editor_pick': return { label: "Editor's Pick", icon: Star, color: 'yellow' }
      case 'top_rated': return { label: 'Top Rated', icon: Star, color: 'purple' }
      default: return { label: '', icon: Star, color: 'gray' }
    }
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
        <div className="space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-2/3 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <Star className="w-8 h-8 text-yellow-500 fill-yellow-500" />
          Featured Articles
        </h1>
        <p className="text-gray-600">Curated content from industry leaders and experts</p>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex gap-3 mb-4 flex-wrap">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-full font-semibold transition ${
              filter === 'all'
                ? 'bg-blue-700 hover:bg-blue-800 text-white'
                : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('trending')}
            className={`px-4 py-2 rounded-full font-semibold transition flex items-center gap-2 ${
              filter === 'trending'
                ? 'bg-blue-700 hover:bg-blue-800 text-white'
                : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Trending
          </button>
          <button
            onClick={() => setFilter('editor_pick')}
            className={`px-4 py-2 rounded-full font-semibold transition flex items-center gap-2 ${
              filter === 'editor_pick'
                ? 'bg-blue-700 hover:bg-blue-800 text-white'
                : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
            }`}
          >
            <Star className="w-4 h-4" />
            Editor&apos;s Pick
          </button>
          <button
            onClick={() => setFilter('top_rated')}
            className={`px-4 py-2 rounded-full font-semibold transition flex items-center gap-2 ${
              filter === 'top_rated'
                ? 'bg-blue-700 hover:bg-blue-800 text-white'
                : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
            }`}
          >
            <Star className="w-4 h-4 fill-current" />
            Top Rated
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search featured articles..."
            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Articles */}
      {filteredArticles.length > 0 ? (
        <div className="space-y-4">
          {filteredArticles.map((article) => {
            const feature = getFeatureLabel(article.featuredReason)
            const FeatureIcon = feature.icon

            return (
              <div
                key={article.id}
                className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
              >
                {/* Featured Badge */}
                <div className="flex items-center gap-2 mb-4">
                  <span className={`px-3 py-1 bg-${feature.color}-100 text-${feature.color}-700 rounded-full text-xs font-semibold flex items-center gap-1`}>
                    <FeatureIcon className="w-3 h-3" />
                    {feature.label}
                  </span>
                </div>

                {/* Author */}
                <div className="flex items-center gap-3 mb-4">
                  <img
                    src={article.author.avatar}
                    alt={article.author.name}
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <p className="font-bold text-gray-900">{article.author.name}</p>
                    <p className="text-sm text-gray-600">{article.author.headline}</p>
                  </div>
                </div>

                {/* Title & Excerpt */}
                <Link href={`/articles/${article.id}`}>
                  <h2 className="text-2xl font-bold text-gray-900 hover:text-blue-700 mb-3 transition cursor-pointer">
                    {article.title}
                  </h2>
                </Link>
                <p className="text-gray-700 mb-4 line-clamp-2">{article.excerpt}</p>

                {/* Meta */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {getDaysAgo(article.publishedAt)}d ago
                    </span>
                    <span>{article.readTime} min read</span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      {formatViews(article.views)}
                    </span>
                    <span>{article.likes} likes</span>
                  </div>
                  <button
                    onClick={() => handleToggleSave(article.id)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition"
                  >
                    {article.isSaved ? (
                      <BookmarkCheck className="w-5 h-5 text-blue-700 fill-current" />
                    ) : (
                      <Bookmark className="w-5 h-5 text-gray-600" />
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Star className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 font-medium mb-2">No featured articles found</p>
          <p className="text-sm text-gray-500">Try adjusting your search or filters</p>
        </div>
      )}
    </main>
  )
}
