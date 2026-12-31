'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { Zap, TrendingUp } from 'lucide-react'

interface Recommendation {
  id: string,
  type: 'connection' | 'job' | 'article' | 'course' | 'company' | 'group',
  title: string,
  description: string
  imageUrl?: string,
  score: number,
  reasons: string[]
  metadata?: {
    company?: string
    location?: string
    salary?: string
    mutualConnections?: number
    skills?: string[]
    trending?: boolean
  }
}

interface RecommendationFilters {
  type: 'all' | 'connection' | 'job' | 'article' | 'course' | 'company' | 'group'
  minScore: number
  trending: boolean
}

export function RecommendationsAIClient() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<RecommendationFilters>({
    type: 'all',
    minScore: 0,
    trending: false
  })
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<'for-you' | 'trending' | 'saved'>('for-you')
  const [imageLoadingStates, setImageLoadingStates] = useState<{ [key: string]: 'loading' | 'loaded' | 'error' }>({})
  const [toastMessage, setToastMessage] = useState('')

  useEffect(() => {
    fetchRecommendations()

    // Real-time updates via polling (60 second interval)
    const pollInterval = setInterval(fetchRecommendations, 60000)
    return () => clearInterval(pollInterval)
  }, [])

  const filterRecommendations = useMemo(() => {
    return (recs: Recommendation[]): Recommendation[] => {
      let filtered = [...recs]

      // Filter by type
      if (filters.type !== 'all') {
        filtered = filtered.filter(r => r.type === filters.type)
      }

      // Filter by minimum score
      filtered = filtered.filter(r => r.score >= filters.minScore)

      // Filter by trending
      if (filters.trending) {
        filtered = filtered.filter(r => r.metadata?.trending === true)
      }

      // Remove dismissed
      filtered = filtered.filter(r => !dismissedIds.has(r.id))

      // Sort by score
      filtered.sort((a, b) => b.score - a.score)

      return filtered
    }
  }, [filters, dismissedIds])

  const filteredRecommendations = useMemo(() => {
    if (activeTab === 'for-you') {
      return filterRecommendations(recommendations)
    } else if (activeTab === 'trending') {
      return filterRecommendations(recommendations).filter(r => r.metadata?.trending === true)
    } else {
      // Saved would come from localStorage/API
      return filterRecommendations(recommendations).slice(0, 5)
    }
  }, [recommendations, activeTab, filterRecommendations])

  const fetchRecommendations = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1000))

      const mockRecommendations: Recommendation[] = [
        {
          id: '1',
          type: 'job',
          title: 'Senior Product Manager at Meta',
          description: 'Lead a team of 8+ product managers in building consumer products',
          imageUrl: '/images/meta-logo.jpg',
          score: 0.95,
          reasons: ['Strong match with your skills', 'Similar to your previous roles', 'High growth potential'],
          metadata: {
            company: 'Meta',
            location: 'San Francisco, CA',
            salary: '$200k - $300k',
            trending: true
          }
        }, {
          id: '2',
          type: 'connection',
          title: 'Alice Johnson - Product Manager at Google',
          description: 'Mutual connections: 12 • Same interests in AI/ML',
          imageUrl: '/images/alice.jpg',
          score: 0.87,
          reasons: ['8 mutual connections', 'Similar skills and interests'],
          metadata: {
            mutualConnections: 8,
            skills: ['Product Management', 'AI', 'Strategy']
          }
        }, {
          id: '3',
          type: 'article',
          title: 'The Future of AI in Product Management',
          description: 'A comprehensive guide to leveraging AI in product decisions',
          imageUrl: '/images/article-ai.jpg',
          score: 0.82,
          reasons: ['Trending in your network', 'Related to your interests'],
          metadata: {
            trending: true
          }
        }, {
          id: '4',
          type: 'course',
          title: 'Advanced Product Strategy',
          description: 'Master product-market fit and scaling strategies',
          imageUrl: '/images/course-strategy.jpg',
          score: 0.75,
          reasons: ['Matches your learning goals', 'Highly rated'],
          metadata: {
            trending: false
          }
        }, {
          id: '5',
          type: 'company',
          title: 'OpenAI',
          description: 'Leading AI research and deployment company',
          imageUrl: '/images/openai-logo.jpg',
          score: 0.92,
          reasons: ['Rapid growth', 'Industry leader', 'Strong culture fit'],
          metadata: {
            trending: true
          }
        }, {
          id: '6',
          type: 'group',
          title: 'AI Product Managers Community',
          description: '12k+ members discussing AI products and strategies',
          imageUrl: '/images/group-ai.jpg',
          score: 0.78,
          reasons: ['Active community', 'Relevant discussions'],
          metadata: {
            trending: false
          }
        }
      ]

      setRecommendations(mockRecommendations)

      // Initialize image loading states
      const loadingStates: { [key: string]: 'loading' | 'loaded' | 'error' } = {}
      mockRecommendations.forEach(rec => {
        if (rec.imageUrl) {
          loadingStates[rec.id] = 'loading'
        }
      })
      setImageLoadingStates(loadingStates)
    } catch (error) {
      console.error('Failed to fetch recommendations:', error)
      setToastMessage('Failed to load recommendations')
    } finally {
      setLoading(false)
    }
  }
  const handleDismiss = (id: string) => {
    setDismissedIds(prev => new Set([...prev, id]))
    setToastMessage('Recommendation dismissed')
  }

  const handleImageLoad = (id: string) => {
    setImageLoadingStates(prev => ({
      ...prev,
      [id]: 'loaded'
    }))
  }

  const handleImageError = (id: string) => {
    setImageLoadingStates(prev => ({
      ...prev,
      [id]: 'error'
    }))
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'job':
        return (
          <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
          </svg>
        )
      case 'connection':
        return (
          <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
          </svg>
        )
      case 'article':
        return (
          <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h12a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6z" />
          </svg>
        )
      case 'course':
        return (
          <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5.951-1.488 5.738 1.488a1 1 0 001.187-1.41l-7-14z" />
          </svg>
        )
      case 'company':
        return (
          <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
          </svg>
        )
      case 'group':
        return (
          <svg className="w-5 h-5 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
          </svg>
        )
      default:
        return null
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.9) return 'bg-green-100 text-green-800'
    if (score >= 0.75) return 'bg-blue-100 text-blue-800'
    if (score >= 0.6) return 'bg-yellow-100 text-yellow-800'
    return 'bg-gray-100 text-gray-800'
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="h-32 bg-gray-200 rounded mb-4"></div>
              <div className="h-4 bg-gray-200 rounded mb-2"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">AI-Powered Recommendations</h1>
        <p className="text-gray-600">Personalized suggestions based on your profile and activity</p>
      </div>

      {/* Filters Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Filters</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Type
            </label>
            <select
              value={filters.type}
              onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value as any }))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              aria-label="Filter recommendations by type"
            >
              <option value="all">All Types</option>
              <option value="job">Jobs</option>
              <option value="connection">People</option>
              <option value="article">Articles</option>
              <option value="course">Courses</option>
              <option value="company">Companies</option>
              <option value="group">Groups</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">
              Minimum Score
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0"
                max="100"
                value={filters.minScore * 100}
                onChange={(e) => setFilters(prev => ({ ...prev, minScore: parseInt(e.target.value) / 100 }))}
                className="flex-1"
                aria-label="Filter by minimum recommendation score"
              />
              <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                {(filters.minScore * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.trending}
                onChange={(e) => setFilters(prev => ({ ...prev, trending: e.target.checked }))}
                className="w-4 h-4 text-blue-600 rounded border-gray-300"
                aria-label="Show only trending recommendations"
              />
              <span className="text-sm font-semibold text-gray-900">Trending only</span>
            </label>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-8">
        <div className="flex gap-8">
          {(['for-you', 'trending', 'saved'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-1 font-semibold text-sm border-b-2 transition ${
                activeTab === tab
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-600'
              }`}
              aria-selected={activeTab === tab}
              role="tab"
            >
              {tab === 'for-you' && 'For You'} {tab === 'trending' && 'Trending'} {tab === 'saved' && 'Saved'}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {filteredRecommendations.length === 0 ? (
          <div className="col-span-full bg-white rounded-lg border border-gray-200 p-12 text-center">
            <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">
              No recommendations match your filters
            </p>
          </div>
        ) : (
          filteredRecommendations.map((recommendation) => (
            <div
              key={recommendation.id}
              role="listitem"
              aria-label={`${recommendation.type}: ${recommendation.title}. Score: ${(recommendation.score * 100).toFixed(0)}%`}
              className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:border-gray-300 transition"
            >
              {/* Image */}
              {recommendation.imageUrl && (
                <div className="relative h-40 bg-gray-200 overflow-hidden">
                  {imageLoadingStates[recommendation.id] === 'loading' && (
                    <div className="absolute inset-0 bg-gray-300 animate-pulse"></div>
                  )}
                  <img
                    src={recommendation.imageUrl}
                    alt={recommendation.title}
                    loading="lazy"
                    onLoad={() => handleImageLoad(recommendation.id)}
                    onError={() => handleImageError(recommendation.id)}
                    className={`w-full h-full object-cover transition-opacity ${
                      imageLoadingStates[recommendation.id] === 'loaded' ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  {imageLoadingStates[recommendation.id] === 'error' && (
                    <div className="absolute inset-0 bg-gray-300 flex items-center justify-center">
                      <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>
              )}
              {/* Content */}
              <div className="p-6">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    {getTypeIcon(recommendation.type)}
                  </div>
                  <span className={`flex-shrink-0 px-3 py-1 text-xs font-semibold rounded-full ${
                    recommendation.score >= 0.9 ? 'bg-green-100 text-green-800' :
                    recommendation.score >= 0.75 ? 'bg-blue-100 text-blue-800' :
                    recommendation.score >= 0.6 ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {(recommendation.score * 100).toFixed(0)}%
                  </span>
                </div>

                <h3 className="text-base font-semibold text-gray-900 mb-2">{recommendation.title}</h3>
                <p className="text-sm text-gray-600 mb-4">{recommendation.description}</p>

                {recommendation.metadata && (
                  <div className="space-y-1 mb-4 text-xs text-gray-600">
                    {recommendation.metadata.company && (
                      <p><strong>Company:</strong> {recommendation.metadata.company}</p>
                    )} {recommendation.metadata.location && (
                      <p><strong>Location:</strong> {recommendation.metadata.location}</p>
                    )} {recommendation.metadata.salary && (
                      <p><strong>Salary:</strong> {recommendation.metadata.salary}</p>
                    )} {recommendation.metadata.mutualConnections && (
                      <p><strong>Mutual:</strong> {recommendation.metadata.mutualConnections} connections</p>
                    )}
                  </div>
                )} {recommendation.reasons.length > 0 && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
                    <p className="text-xs font-semibold text-blue-900 mb-2">Why matched:</p>
                    <ul className="text-xs text-blue-800 space-y-1">
                      {recommendation.reasons.map((reason, idx) => (
                        <li key={idx}>• {reason}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex gap-2 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => handleDismiss(recommendation.id)}
                    className="flex-1 px-3 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                    aria-label={`Dismiss recommendation for ${recommendation.title}`}
                  >
                    Dismiss
                  </button>
                  <button
                    className="flex-1 px-3 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition"
                    aria-label={`View ${recommendation.type}: ${recommendation.title}`}
                  >
                    View
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-blue-900 mb-2">AI-Powered Recommendations</h3>
            <p className="text-sm text-blue-800">
              Our AI analyzes your profile, activity, and preferences to recommend opportunities most likely to interest you. Recommendations update every minute as new opportunities appear.
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
