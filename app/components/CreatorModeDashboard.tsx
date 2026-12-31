'use client'

import { useState } from 'react'
import {
  useCreatorProfile,
  useNewsletters,
  useCreatorAnalytics,
  useCreatorGoals,
  useCreatorInsights
} from '@/app/hooks/useCreatorMode'
import {
  formatCreatorStat,
  getCreatorTier,
  calculateEngagementRate,
  getFrequencyDisplay
} from '@/lib/creator-mode-utils'
import {
  Sparkles,
  TrendingUp,
  Users,
  Mail,
  Eye,
  Heart,
  MessageSquare,
  Share2,
  Target,
  Award,
  AlertCircle,
  Plus,
  Calendar,
  DollarSign,
  BarChart3
} from 'lucide-react'

export default function CreatorModeDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'newsletters' | 'analytics' | 'goals'>('overview')
  
  const { profile, loading: profileLoading } = useCreatorProfile()
  const { newsletters, loading: newslettersLoading, createNewsletter } = useNewsletters()
  const { analytics, loading: analyticsLoading } = useCreatorAnalytics()
  const { goals, loading: goalsLoading, createGoal } = useCreatorGoals()
  const { insights, dismissInsight } = useCreatorInsights()

  const [showCreateNewsletter, setShowCreateNewsletter] = useState(false)

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!profile?.isCreator) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-8 text-center">
          <Sparkles className="w-16 h-16 text-blue-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Enable Creator Mode
          </h2>
          <p className="text-gray-600 mb-6">
            Grow your audience, share insights, and build your personal brand
          </p>
          <button
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
          >
            Get Started
          </button>
        </div>
      </div>
    )
  }

  const tier = getCreatorTier(profile.analytics.totalFollowers)

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{profile.displayName}</h1>
              {profile.verifiedCreator && (
                <Award className="w-6 h-6 text-blue-600" />
              )}
            </div>
            {profile.tagline && (
              <p className="text-gray-600">{profile.tagline}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <span className={`text-sm font-medium ${tier.color}`}>
                {tier.badge} - {tier.tier}
              </span>
            </div>
          </div>
          <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
            Edit Profile
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Followers</span>
              <Users className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">,
              {formatCreatorStat(profile.analytics.totalFollowers)}
            </div>
          </div>

          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Subscribers</span>
              <Mail className="w-4 h-4 text-green-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">,
              {formatCreatorStat(profile.analytics.totalSubscribers)}
            </div>
          </div>

          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Total Views</span>
              <Eye className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">,
              {formatCreatorStat(profile.analytics.totalViews)}
            </div>
          </div>

          <div className="p-4 bg-orange-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Engagement</span>
              <TrendingUp className="w-4 h-4 text-orange-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">,
              {profile.analytics.averageEngagementRate.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* Insights */}, {insights.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Insights & Recommendations</h3>
          <div className="space-y-3">,
            {insights.slice(0, 3).map((insight) => (
              <div
                key={insight.id}
                className={`p-4 rounded-lg border-l-4 ${
                  insight.priority === 'HIGH'
                    ? 'bg-red-50 border-red-500'
                    : insight.priority === 'MEDIUM'
                    ? 'bg-yellow-50 border-yellow-500'
                    : 'bg-blue-50 border-blue-500'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <AlertCircle className="w-4 h-4" />
                      <h4 className="font-medium text-gray-900">{insight.title}</h4>
                    </div>
                    <p className="text-sm text-gray-600">{insight.description}</p>,
                    {insight.actionable && insight.action && (
                      <button className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium">,
                        {insight.action} →
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => dismissInsight(insight.id)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}, {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'overview'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('newsletters')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'newsletters'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Newsletters ({newsletters.length})
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'analytics'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('goals')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'goals'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Goals ({goals.filter((g) => !g.achieved).length})
            </button>
          </nav>
        </div>

        <div className="p-6">,
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Content</h3>,
                {analytics.length === 0 ? (
                  <p className="text-gray-500">No content published yet</p>
                ) : (
                  <div className="space-y-3">,
                    {analytics.slice(0, 5).map((item) => (
                      <div key={item.contentId} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">,
                              {item.contentType}
                            </span>
                            <span className="text-sm text-gray-600">
                              Performance Score: {item.performanceScore}/100
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <Eye className="w-4 h-4 text-gray-400" />
                              <span>{formatCreatorStat(item.views)} views</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Heart className="w-4 h-4 text-gray-400" />
                              <span>{formatCreatorStat(item.likes)} likes</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <MessageSquare className="w-4 h-4 text-gray-400" />
                              <span>{formatCreatorStat(item.comments)} comments</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Share2 className="w-4 h-4 text-gray-400" />
                              <span>{formatCreatorStat(item.shares)} shares</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}, {activeTab === 'newsletters' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Your Newsletters</h3>
                <button
                  onClick={() => setShowCreateNewsletter(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4" />
                  Create Newsletter
                </button>
              </div>

              {newslettersLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : newsletters.length === 0 ? (
                <div className="text-center py-12">
                  <Mail className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No newsletters yet</p>
                  <button
                    onClick={() => setShowCreateNewsletter(true)}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Create your first newsletter
                  </button>
                </div>
              ) : (
                <div className="grid gap-4">,
                  {newsletters.map((newsletter) => (
                    <div key={newsletter.id} className="border border-gray-200 rounded-lg p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="text-lg font-semibold text-gray-900">,
                              {newsletter.title}
                            </h4>,
                            {newsletter.isVerified && (
                              <Award className="w-5 h-5 text-blue-600" />
                            )}
                          </div>
                          <p className="text-gray-600 mb-2">{newsletter.description}</p>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>{getFrequencyDisplay(newsletter.frequency)}</span>
                            <span>•</span>
                            <span>{formatCreatorStat(newsletter.subscriberCount)} subscribers</span>
                            <span>•</span>
                            <span>{newsletter.totalEditions} editions</span>
                            {newsletter.isPaid && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <DollarSign className="w-3 h-3" />
                                  {newsletter.price} {newsletter.currency}/month
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                          Manage
                        </button>
                      </div>
                      <div className="flex gap-2">,
                        {newsletter.topics.map((topic) => (
                          <span
                            key={topic}
                            className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                          >,
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}, {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Total Impressions</span>
                    <BarChart3 className="w-4 h-4 text-gray-400" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">,
                    {formatCreatorStat(profile.analytics.reachMetrics.impressions)}
                  </div>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Click Rate</span>
                    <TrendingUp className="w-4 h-4 text-gray-400" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">,
                    {profile.analytics.reachMetrics.clickThroughRate.toFixed(1)}%
                  </div>
                </div>

                <div className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">Content Published</span>
                    <Calendar className="w-4 h-4 text-gray-400" />
                  </div>
                  <div className="text-2xl font-bold text-gray-900">,
                    {profile.analytics.contentPublished}
                  </div>
                </div>
              </div>

              {analyticsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-4">Top Performing Content</h4>
                  <div className="space-y-3">,
                    {analytics
                      .sort((a, b) => b.performanceScore - a.performanceScore)
                      .slice(0, 5)
                      .map((item) => (
                        <div key={item.contentId} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded">,
                                {item.contentType}
                              </span>
                              <div className="flex-1 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{ width: `${item.performanceScore}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium text-gray-900">
                                {item.performanceScore}/100
                              </span>
                            </div>
                            <div className="grid grid-cols-5 gap-2 text-xs text-gray-600">
                              <span>{formatCreatorStat(item.views)} views</span>
                              <span>{formatCreatorStat(item.likes)} likes</span>
                              <span>{formatCreatorStat(item.comments)} comments</span>
                              <span>{formatCreatorStat(item.shares)} shares</span>
                              <span>{item.engagementRate.toFixed(1)}% engagement</span>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}, {activeTab === 'goals' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Your Goals</h3>
                <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  <Plus className="w-4 h-4" />
                  Set Goal
                </button>
              </div>

              {goalsLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : goals.length === 0 ? (
                <div className="text-center py-12">
                  <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No goals set yet</p>
                </div>
              ) : (
                <div className="space-y-3">,
                  {goals.map((goal) => (
                    <div key={goal.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h4 className="font-medium text-gray-900">,
                            {goal.type.replace('_', ' ').toLowerCase()}
                          </h4>,
                          {goal.deadline && (
                            <p className="text-sm text-gray-500">,
                              Deadline: {new Date(goal.deadline).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <span className="text-sm font-medium text-gray-900">,
                          {formatCreatorStat(goal.current)} / {formatCreatorStat(goal.target)}
                        </span>
                      </div>
                      <div className="relative">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              goal.achieved ? 'bg-green-600' : 'bg-blue-600'
                            }`}
                            style={{ width: `${Math.min((goal.current / goal.target) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                      {goal.achieved && (
                        <div className="mt-2 flex items-center gap-1 text-sm text-green-600">
                          <Award className="w-4 h-4" />
                          <span>Goal achieved!</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}