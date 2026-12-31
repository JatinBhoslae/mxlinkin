'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { Heart, MessageCircle, Share2, MoreVertical, Star, Plus } from 'lucide-react'
import { formatRecommendations, getRecommendationStats } from '@/lib/profile-utils'

interface RecommendationsSectionProps {
  recommendations?: any[]
  isOwnProfile?: boolean
  recommendationCount?: number
  onRequestRecommendation?: () => void
  onWriteRecommendation?: () => void
}

export default function RecommendationsSection({
  recommendations = [],
  isOwnProfile = false,
  recommendationCount = 0,
  onRequestRecommendation,
  onWriteRecommendation
}: RecommendationsSectionProps) {
  const [likedRecommendations, setLikedRecommendations] = useState<string[]>([])
  const [showRequestForm, setShowRequestForm] = useState(false)
  const [requestMessage, setRequestMessage] = useState('')

  const formattedRecs = formatRecommendations(recommendations)
  const stats = getRecommendationStats(recommendations)

  const handleLike = (recId: string) => {
    setLikedRecommendations(prev =>
      prev.includes(recId) ? prev.filter(id => id !== recId) : [...prev, recId]
    )
  }

  const handleRequestRecommendation = () => {
    if (onRequestRecommendation) {
      onRequestRecommendation()
      setShowRequestForm(false)
      setRequestMessage('')
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Star className="text-amber-500" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Recommendations</h2>
          <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
            {stats.total}
          </span>
        </div>
        <div className="flex gap-2">
          {isOwnProfile && (
            <button
              onClick={onRequestRecommendation}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              <Plus size={18} />
              Request
            </button>
          )}
          {!isOwnProfile && (
            <button
              onClick={onWriteRecommendation}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              <Plus size={18} />
              Recommend
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      {stats.total > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            <p className="text-xs text-gray-600 mt-1">Total</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{stats.publicCount}</p>
            <p className="text-xs text-gray-600 mt-1">Public</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900">{stats.recentCount}</p>
            <p className="text-xs text-gray-600 mt-1">Recent (30d)</p>
          </div>
        </div>
      )}
      
      {/* Recommendations List */}
      {formattedRecs.length > 0 ? (
        <div className="space-y-4">
          {formattedRecs.map(rec => (
            <div key={rec.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
              {/* Recommender Info */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex gap-3 flex-1">
                  <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                    {rec.giverImage ? (
                      <Image
                        src={rec.giverImage}
                        alt={rec.giverName}
                        width={48}
                        height={48}
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 font-semibold">
                        {rec.giverName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{rec.giverName}</h3>
                    {rec.giverTitle && (
                      <p className="text-sm text-gray-600">{rec.giverTitle}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      {rec.relationship} · {new Date(rec.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {isOwnProfile && (
                  <button className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100">
                    <MoreVertical size={18} />
                  </button>
                )}
              </div>

              {/* Recommendation Text */}
              <p className="text-gray-700 text-sm mb-3 line-clamp-3">{rec.content}</p>

              {/* Engagement Stats */}
              <div className="flex items-center gap-4 text-xs text-gray-600">
                <button
                  onClick={() => handleLike(rec.id)}
                  className={`flex items-center gap-1 ${
                    likedRecommendations.includes(rec.id)
                      ? 'text-red-600'
                      : 'hover:text-red-600'
                  }`}
                >
                  <Heart
                    size={16}
                    className={likedRecommendations.includes(rec.id) ? 'fill-current' : ''}
                  />
                  {rec.upvotes || 0}
                </button>
                <button className="flex items-center gap-1 hover:text-blue-600">
                  <MessageCircle size={16} />
                  Reply
                </button>
                <button className="flex items-center gap-1 hover:text-blue-600">
                  <Share2 size={16} />
                  Share
                </button>
              </div>

              {/* Privacy Badge */}
              {!rec.isPublic && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                    Private
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <Star className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600 mb-4">
            {isOwnProfile
              ? 'No recommendations yet'
              : 'This person has no recommendations yet'}
          </p>
          {isOwnProfile && (
            <button
              onClick={onRequestRecommendation}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              Request your first recommendation
            </button>
          )}
        </div>
      )}
      
      {/* Info Box */}
      {isOwnProfile && stats.total === 0 && (
        <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
          <p className="text-sm text-amber-900">
            Recommendations help others learn about your professional strengths. Request recommendations from people you've worked with.
          </p>
        </div>
      )}
    </div>
  )
}