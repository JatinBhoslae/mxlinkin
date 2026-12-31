'use client'

import { useState, useEffect } from 'react'
import { useFeatureAccess } from '@/contexts/PremiumContext'
import { UpgradePrompt } from '@/components/PremiumGate'
import Link from 'next/link'

interface BuyingSignal {
  signal: string
  strength: string
  description: string
}

interface Recommendation {
  userId: string
  name: string
  image: string | null
  headline: string | null
  location: string | null
  currentTitle: string | null
  currentCompany: string | null
  industry: string | null
  connections: number
  recentActivity: number
  leadScore: number
  scoreGrade: string
  priority: string
  leadScoreBreakdown: {
    profile: number
    activity: number
    network: number
    relevance: number
  }
  matchScore: number
  recommendationReason: string
  buyingSignals: BuyingSignal[]
  skills: string[]
}

interface Insights {
  topIndustries: string[]
  topKeywords: string[]
  totalSavedLeads: number
  conversionRate: number
}

export function RecommendationsClient() {
  const { hasAccess } = useFeatureAccess('sales_navigator')
  const [loading, setLoading] = useState(true)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [insights, setInsights] = useState<Insights | null>(null)
  const [activeFilter, setActiveFilter] = useState<'all' | 'hot' | 'growth' | 'new_market'>(
    'all'
  )

  useEffect(() => {
    if (hasAccess) {
      fetchRecommendations()
    }
  }, [hasAccess, activeFilter])

  const fetchRecommendations = async () => {
    setLoading(true)
    try {
      const response = await fetch(
        `/api/sales/recommendations?type=${activeFilter}&limit=20`
      )
      const data = await response.json()

      if (response.ok) {
        setRecommendations(data.recommendations)
        setInsights(data.insights)
      } else {
        console.error('Error:', data.error)
      }
    } catch (error) {
      console.error('Failed to fetch recommendations:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <UpgradePrompt feature="sales_navigator" />
        </div>
      </div>
    )
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'hot':
        return 'text-red-600 bg-red-50'
      case 'warm':
        return 'text-orange-600 bg-orange-50'
      case 'cold':
        return 'text-blue-600 bg-blue-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  const getGradeColor = (grade: string) => {
    if (grade.startsWith('A')) return 'text-green-600 font-bold'
    if (grade.startsWith('B')) return 'text-blue-600 font-semibold'
    if (grade.startsWith('C')) return 'text-orange-600'
    return 'text-gray-600'
  }

  const filterOptions = [
    { value: 'all', label: 'All Recommendations', icon: '⭐' },
    { value: 'hot', label: 'Hot Leads', icon: '🔥' },
    { value: 'growth', label: 'Growth Opportunities', icon: '📈' },
    { value: 'new_market', label: 'New Markets', icon: '🌍' },
  ]

  return (
    <div className="max-w-[1128px] mx-auto px-6 py-6">
      {/* Insights Cards */}
      {insights && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded border border-gray-200 p-4">
            <div className="text-xs text-gray-600 font-medium">Total Leads Saved</div>
            <div className="text-2xl font-semibold text-gray-900 mt-1">
              {insights.totalSavedLeads}
            </div>
          </div>
          <div className="bg-white rounded border border-gray-200 p-4">
            <div className="text-xs text-gray-600 font-medium">Conversion Rate</div>
            <div className="text-2xl font-semibold text-green-600 mt-1">
              {insights.conversionRate}%
            </div>
          </div>
          <div className="bg-white rounded border border-gray-200 p-4">
            <div className="text-xs text-gray-600 font-medium">Top Industry</div>
            <div className="text-2xl font-semibold text-blue-600 mt-1 truncate">
              {insights.topIndustries[0] || '—'}
            </div>
          </div>
          <div className="bg-white rounded border border-gray-200 p-4">
            <div className="text-xs text-gray-600 font-medium">Top Skills</div>
            <div className="text-lg font-semibold text-purple-600 mt-1">
              {insights.topKeywords.slice(0, 2).join(', ') || '—'}
            </div>
          </div>
        </div>
      )}
      {/* Filters */}
      <div className="bg-white rounded border border-gray-200 mb-4">
        <div className="p-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900 text-sm">Filter by Type</h2>
        </div>
        <div className="grid grid-cols-4 gap-2 p-4">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setActiveFilter(option.value as any)}
              className={`px-4 py-2.5 rounded-full font-semibold text-sm transition-colors ${
                activeFilter === option.value
                  ? 'bg-blue-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              <span className="mr-2">{option.icon}</span>
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded border border-gray-200 p-12 text-center text-gray-500">
            Loading recommendations...
          </div>
        ) : recommendations.length === 0 ? (
          <div className="bg-white rounded border border-gray-200 p-12 text-center text-gray-500">
            No recommendations found for this filter
          </div>
        ) : (
          recommendations.map((rec) => (
            <div
              key={rec.userId}
              className="bg-white rounded border border-gray-200 p-6 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start gap-4">
                {/* Avatar */}
                <div className="flex-shrink-0">
                  {rec.image ? (
                    <img
                      src={rec.image}
                      alt={rec.name}
                      className="w-16 h-16 rounded-full"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-xl font-semibold">
                      {rec.name.charAt(0)}
                    </div>
                  )}
                </div>

                {/* Main Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <Link
                        href={`/profile/${rec.userId}`}
                        className="text-lg font-semibold text-gray-900 hover:text-blue-600"
                      >
                        {rec.name}
                      </Link>
                      {rec.headline && (
                        <p className="text-sm text-gray-600 mt-0.5">{rec.headline}</p>
                      )}
                      {rec.location && (
                        <p className="text-sm text-gray-500">📍 {rec.location}</p>
                      )}
                    </div>

                    {/* Scores */}
                    <div className="flex items-end gap-4 ml-4">
                      <div className="text-right">
                        <div className="text-xs text-gray-500 mb-1">Lead Score</div>
                        <div className="flex items-center gap-1">
                          <span className={`text-2xl font-bold ${getGradeColor(rec.scoreGrade)}`}>
                            {rec.scoreGrade}
                          </span>
                          <span className="text-sm text-gray-500">({rec.leadScore}/100)</span>
                        </div>
                        <span
                          className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-1 ${getPriorityColor(
                            rec.priority
                          )}`}
                        >
                          {rec.priority.toUpperCase()}
                        </span>
                      </div>

                      <div className="text-right">
                        <div className="text-xs text-gray-500 mb-1">Match Score</div>
                        <div className="text-2xl font-bold text-purple-600">
                          {rec.matchScore}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recommendation Reason */}
                  <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-900">
                      <span className="font-semibold">Why recommended:</span> {rec.recommendationReason}
                    </p>
                  </div>

                  {/* Current Position */}
                  {(rec.currentTitle || rec.currentCompany) && (
                    <div className="mt-3 text-sm">
                      <span className="font-medium text-gray-900">{rec.currentTitle}</span>
                      {rec.currentCompany && (
                        <span className="text-gray-600"> at {rec.currentCompany}</span>
                      )}
                    </div>
                  )}
                  {/* Skills */}
                  {rec.skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {rec.skills.map((skill, idx) => (
                        <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                  {/* Buying Signals */}
                  {rec.buyingSignals.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {rec.buyingSignals.map((signal, idx) => (
                        <span
                          key={idx}
                          className={`px-2 py-1 text-xs rounded ${
                            signal.strength === 'strong'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}
                          title={signal.description}
                        >
                          ⚡ {signal.signal.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  )}
                  {/* Score Breakdown */}
                  <div className="mt-4 grid grid-cols-4 gap-3 text-center">
                    <div className="bg-gray-50 p-2 rounded">
                      <div className="text-xs text-gray-500">Profile</div>
                      <div className="text-sm font-semibold text-gray-900">
                        {rec.leadScoreBreakdown.profile}/25
                      </div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded">
                      <div className="text-xs text-gray-500">Activity</div>
                      <div className="text-sm font-semibold text-gray-900">
                        {rec.leadScoreBreakdown.activity}/25
                      </div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded">
                      <div className="text-xs text-gray-500">Network</div>
                      <div className="text-sm font-semibold text-gray-900">
                        {rec.leadScoreBreakdown.network}/20
                      </div>
                    </div>
                    <div className="bg-gray-50 p-2 rounded">
                      <div className="text-xs text-gray-500">Relevance</div>
                      <div className="text-sm font-semibold text-gray-900">
                        {rec.leadScoreBreakdown.relevance}/30
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={async () => {
                        try {
                          const response = await fetch('/api/sales/leads', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ userId: rec.userId }),
                          })
                          if (response.ok) {
                            alert('Lead saved successfully!')
                            // Refresh recommendations
                            fetchRecommendations()
                          }
                        } catch (error) {
                          console.error('Failed to save lead:', error)
                        }
                      }}
                      className="px-4 py-2 bg-blue-700 text-white text-sm rounded-full font-semibold hover:bg-blue-800"
                    >
                      Save Lead
                    </button>
                    <Link
                      href={`/profile/${rec.userId}`}
                      className="px-4 py-2 border border-gray-300 text-sm rounded-full hover:bg-gray-50 text-gray-700 font-semibold"
                    >
                      View Profile
                    </Link>
                    <button className="px-4 py-2 border border-gray-300 text-sm rounded-full hover:bg-gray-50 text-gray-700 font-semibold">
                      Send InMail
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
