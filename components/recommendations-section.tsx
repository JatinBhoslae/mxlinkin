'use client'

import { useState, useEffect } from 'react'
import { MessageSquare, Plus } from 'lucide-react'

interface Recommendation {
  id: string
  recommenderName: string
  recommenderTitle: string
  recommenderImage?: string
  relationship: string
  text: string
  createdAt: Date
}

export function RecommendationsSection({ userId }: { userId: string }) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [showRequest, setShowRequest] = useState(false)

  useEffect(() => {
    fetchRecommendations()
  }, [userId])

  const fetchRecommendations = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/users/${userId}/recommendations`)
      const data = await response.json()
      setRecommendations(data.recommendations || [])
    } catch (error) {
      console.error('Failed to fetch recommendations:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4 animate-pulse"></div>
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="border border-gray-200 rounded-lg p-4 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-full"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-gray-600" />
          <h2 className="text-xl font-semibold text-gray-900">Recommendations</h2>
          <span className="text-sm text-gray-600">({recommendations.length})</span>
        </div>
        <button
          onClick={() => setShowRequest(!showRequest)}
          className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Ask for recommendation
        </button>
      </div>

      {recommendations.length === 0 ? (
        <div className="text-center py-12">
          <MessageSquare className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 mb-2">No recommendations yet</p>
          <p className="text-sm text-gray-500">
            Request recommendations from people you've worked with
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations.map((rec) => (
            <div key={rec.id} className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                  {rec.recommenderName[0]}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{rec.recommenderName}</h3>
                  <p className="text-sm text-gray-600">{rec.recommenderTitle}</p>
                  <p className="text-xs text-gray-500 mt-1">{rec.relationship}</p>
                </div>
              </div>

              <p className="text-gray-700 leading-relaxed">{rec.text}</p>

              <p className="text-xs text-gray-500 mt-4">
                {new Date(rec.createdAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
