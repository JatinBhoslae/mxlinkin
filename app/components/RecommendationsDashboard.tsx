'use client'

import { useState } from 'react'
import {
  useRecommendations,
  useRecommendationRequests,
  useGivenRecommendations,
  useRecommendationInsights
} from '@/app/hooks/useRecommendations'
import {
  sortRecommendations,
  filterRecommendations,
  getRelationshipDisplay,
  formatRecommendationDate,
  getRecommendationQuality,
  calculateRecommendationStrength,
  daysUntilExpiry
} from '@/lib/recommendations-utils'
import {
  ThumbsUp,
  Pin,
  Eye,
  EyeOff,
  MoreVertical,
  Star,
  Award,
  MessageSquare,
  Send,
  Calendar,
  AlertCircle,
  CheckCircle,
  Users,
  TrendingUp
} from 'lucide-react'

export default function RecommendationsDashboard() {
  const [activeTab, setActiveTab] = useState<'received' | 'given' | 'requests'>('received')
  const [selectedRelationship, setSelectedRelationship] = useState<string>('all')
  
  const { recommendations, loading: recLoading, togglePin, toggleVisibility, markHelpful } = useRecommendations()
  const { requests, sentRequests, loading: reqLoading, respondToRequest, cancelRequest } = useRecommendationRequests()
  const { givenRecommendations, loading: givenLoading } = useGivenRecommendations()
  const { insights } = useRecommendationInsights()

  const [showRequestModal, setShowRequestModal] = useState(false)

  // Filter recommendations
  const filteredRecommendations = filterRecommendations(recommendations, {
    relationships: selectedRelationship !== 'all' ? [selectedRelationship as any] : undefined
  })

  const sortedRecommendations = sortRecommendations(filteredRecommendations, 'pinned')

  // Get stats
  const totalReceived = recommendations.length
  const totalGiven = givenRecommendations.length
  const pendingRequests = requests.length
  const pinnedCount = recommendations.filter((r) => r.isPinned).length

  if (recLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto p-6">,
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Recommendations</h1>
            <p className="text-gray-600">
              Build your credibility with professional recommendations
            </p>
          </div>
          <button
            onClick={() => setShowRequestModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Send className="w-4 h-4" />
            Ask for Recommendation
          </button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Received</span>
              <Award className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{totalReceived}</div>
          </div>

          <div className="p-4 bg-green-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Given</span>
              <MessageSquare className="w-4 h-4 text-green-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{totalGiven}</div>
          </div>

          <div className="p-4 bg-purple-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Pending</span>
              <Calendar className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{pendingRequests}</div>
          </div>

          <div className="p-4 bg-yellow-50 rounded-lg">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Featured</span>
              <Pin className="w-4 h-4 text-yellow-600" />
            </div>
            <div className="text-2xl font-bold text-gray-900">{pinnedCount}</div>
          </div>
        </div>
      </div>

      {/* Insights */}, {insights && insights.topSkillsMentioned.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Skills Mentioned</h3>
          <div className="flex flex-wrap gap-2">,
            {insights.topSkillsMentioned.slice(0, 10).map((item) => (
              <span
                key={item.skill}
                className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium"
              >,
                {item.skill} ({item.count})
              </span>
            ))}
          </div>
        </div>
      )}, {/* Pending Requests Alert */}, {requests.length > 0 && (
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6 rounded-r-lg">
          <div className="flex items-start">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 mr-3" />
            <div className="flex-1">
              <h4 className="font-medium text-yellow-900 mb-1">,
                {requests.length} Pending Recommendation Request{requests.length !== 1 ? 's' : ''}
              </h4>
              <p className="text-sm text-yellow-700">
                People are waiting for your recommendations. Help them showcase their skills!
              </p>
            </div>
            <button
              onClick={() => setActiveTab('requests')}
              className="text-yellow-700 hover:text-yellow-900 font-medium text-sm"
            >
              View →
            </button>
          </div>
        </div>
      )}, {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('received')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'received'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Received ({totalReceived})
            </button>
            <button
              onClick={() => setActiveTab('given')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'given'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Given ({totalGiven})
            </button>
            <button
              onClick={() => setActiveTab('requests')}
              className={`px-6 py-3 text-sm font-medium border-b-2 relative ${
                activeTab === 'requests'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Requests ({requests.length}),
              {requests.length > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
              )}
            </button>
          </nav>
        </div>

        <div className="p-6">,
          {activeTab === 'received' && (
            <div className="space-y-4">,
              {/* Filter */}
              <div className="flex gap-4 mb-6">
                <select
                  value={selectedRelationship}
                  onChange={(e) => setSelectedRelationship(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Relationships</option>
                  <option value="COLLEAGUE">Colleagues</option>
                  <option value="MANAGER">Managers</option>
                  <option value="CLIENT">Clients</option>
                  <option value="MENTOR">Mentors</option>
                  <option value="MENTEE">Mentees</option>
                  <option value="VENDOR">Service Providers</option>
                </select>
              </div>

              {sortedRecommendations.length === 0 ? (
                <div className="text-center py-12">
                  <Award className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">No recommendations yet</p>
                  <button
                    onClick={() => setShowRequestModal(true)}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Request your first recommendation
                  </button>
                </div>
              ) : (
                <div className="space-y-4">,
                  {sortedRecommendations.map((rec) => {
                    const relationship = getRelationshipDisplay(rec.relationship)
                    const quality = getRecommendationQuality(rec)
                    const strength = calculateRecommendationStrength(rec)

                    return (
                      <div
                        key={rec.id}
                        className={`p-6 border rounded-lg ${
                          rec.isPinned ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200'
                        }`}
                      >,
                        {rec.isPinned && (
                          <div className="flex items-center gap-2 mb-3">
                            <Pin className="w-4 h-4 text-yellow-600" />
                            <span className="text-sm font-medium text-yellow-700">
                              Featured Recommendation
                            </span>
                          </div>
                        )}

                        <div className="flex items-start gap-4 mb-4">
                          <div className="flex-shrink-0 w-14 h-14 bg-gray-200 rounded-full"></div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className="font-semibold text-gray-900">,
                                  {rec.recommenderName}
                                </h4>,
                                {rec.recommenderHeadline && (
                                  <p className="text-sm text-gray-600">{rec.recommenderHeadline}</p>
                                )}
                                <div className="flex items-center gap-2 mt-1">
                                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                                    {relationship.icon} {relationship.label}
                                  </span>
                                  {rec.position && rec.company && (
                                    <span className="text-xs text-gray-500">
                                      {rec.position} at {rec.company}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => togglePin(rec.id)}
                                  className={`p-2 rounded hover:bg-gray-100 ${
                                    rec.isPinned ? 'text-yellow-600' : 'text-gray-400'
                                  }`}
                                  title="Pin recommendation"
                                >
                                  <Pin className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => toggleVisibility(rec.id)}
                                  className="p-2 rounded hover:bg-gray-100 text-gray-400"
                                  title="Toggle visibility"
                                >,
                                  {rec.isPublic ? (
                                    <Eye className="w-4 h-4" />
                                  ) : (
                                    <EyeOff className="w-4 h-4" />
                                  )}
                                </button>
                                <button className="p-2 rounded hover:bg-gray-100 text-gray-400">
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <p className="text-gray-800 mb-4 leading-relaxed">"{rec.content}"</p>

                            {/* Highlights */}, {rec.highlights.length > 0 && (
                              <div className="mb-4">
                                <h5 className="text-sm font-medium text-gray-700 mb-2">
                                  Key Strengths:
                                </h5>
                                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">,
                                  {rec.highlights.map((highlight, idx) => (
                                    <li key={idx}>{highlight}</li>
                                  ))}
                                </ul>
                              </div>
                            )}, {/* Skills */}, {rec.skills.length > 0 && (
                              <div className="flex flex-wrap gap-2 mb-4">,
                                {rec.skills.map((skill) => (
                                  <span
                                    key={skill}
                                    className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                                  >,
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            )}, {/* Quality Indicator */}
                            <div className="mb-4">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs text-gray-500">
                                  Recommendation Strength
                                </span>
                                <span className="text-xs font-medium text-gray-900">
                                  {strength}/100
                                </span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-1.5">
                                <div
                                  className="bg-blue-600 h-1.5 rounded-full"
                                  style={{ width: `${strength}%` }}
                                />
                              </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                              <div className="flex items-center gap-4 text-sm text-gray-500">
                                <span>{formatRecommendationDate(rec.createdAt)}</span>,
                                {rec.yearsWorkedTogether && (
                                  <>
                                    <span>•</span>
                                    <span>
                                      Worked together {rec.yearsWorkedTogether} year,
                                      {rec.yearsWorkedTogether !== 1 ? 's' : ''}
                                    </span>
                                  </>
                                )}
                              </div>
                              <button
                                onClick={() => markHelpful(rec.id)}
                                className="flex items-center gap-1 text-gray-500 hover:text-blue-600"
                              >
                                <ThumbsUp className="w-4 h-4" />
                                <span className="text-sm">{rec.helpfulCount}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}, {activeTab === 'given' && (
            <div className="space-y-4">,
              {givenLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : givenRecommendations.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">You haven't given any recommendations yet</p>'
                  <p className="text-sm text-gray-600">
                    Help your colleagues showcase their skills by writing recommendations
                  </p>
                </div>
              ) : (
                <div className="space-y-3">,
                  {givenRecommendations.map((rec) => (
                    <div key={rec.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-start gap-4">
                        <div className="flex-shrink-0 w-12 h-12 bg-gray-200 rounded-full"></div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <h4 className="font-medium text-gray-900">{rec.recommendeeName}</h4>
                              <span className="text-xs text-gray-500">,
                                {getRelationshipDisplay(rec.relationship).label}
                              </span>
                            </div>
                            <span className="text-sm text-gray-500">,
                              {formatRecommendationDate(rec.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                            "{rec.content}"
                          </p>
                          <button className="text-sm text-blue-600 hover:text-blue-700">
                            View full recommendation
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}, {activeTab === 'requests' && (
            <div className="space-y-6">,
              {/* Received Requests */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Requests from Others ({requests.length})
                </h3>,
                {reqLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  </div>
                ) : requests.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-gray-300 rounded-lg">
                    <CheckCircle className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500">No pending requests</p>
                  </div>
                ) : (
                  <div className="space-y-3">,
                    {requests.map((request) => {
                      const daysLeft = daysUntilExpiry(request.expiresAt)
                      const relationship = getRelationshipDisplay(request.relationship)

                      return (
                        <div key={request.id} className="p-4 border border-gray-200 rounded-lg">
                          <div className="flex items-start gap-4">
                            <div className="flex-shrink-0 w-12 h-12 bg-gray-200 rounded-full"></div>
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-2">
                                <div>
                                  <h4 className="font-medium text-gray-900">
                                    {request.requesterName}
                                  </h4>
                                  <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                                    {relationship.icon} {relationship.label}
                                  </span>
                                </div>
                                <span className="text-xs text-gray-500">
                                  {daysLeft} day{daysLeft !== 1 ? 's' : ''} left
                                </span>
                              </div>
                              {request.message && (
                                <p className="text-sm text-gray-600 mb-3">"{request.message}"</p>
                              )}
                              <div className="flex gap-2">
                                <button
                                  onClick={() => respondToRequest(request.id, 'accept')}
                                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                                >
                                  Write Recommendation
                                </button>
                                <button
                                  onClick={() => respondToRequest(request.id, 'decline')}
                                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm font-medium"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Sent Requests */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Your Requests ({sentRequests.length})
                </h3>,
                {sentRequests.length === 0 ? (
                  <div className="text-center py-8 border border-dashed border-gray-300 rounded-lg">
                    <Send className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 mb-3">You haven't sent any requests</p>'
                    <button
                      onClick={() => setShowRequestModal(true)}
                      className="text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Ask for a recommendation
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">,
                    {sentRequests.map((request) => {
                      const daysLeft = daysUntilExpiry(request.expiresAt)

                      return (
                        <div key={request.id} className="p-4 border border-gray-200 rounded-lg">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-medium text-gray-900 mb-1">,
                                {request.recipientName}
                              </h4>
                              <p className="text-sm text-gray-600">,
                                {getRelationshipDisplay(request.relationship).label}
                              </p>
                              <span className="text-xs text-gray-500">
                                Sent {formatRecommendationDate(request.createdAt)} • {daysLeft} days
                                left
                              </span>
                            </div>
                            <button
                              onClick={() => cancelRequest(request.id)}
                              className="text-sm text-red-600 hover:text-red-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}