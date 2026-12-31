'use client'

import React from 'react'
import Image from 'next/image'
import { UserPlus, Users, Zap } from 'lucide-react'
import { ConnectionRecommendation } from '@/lib/networking-utils'

interface RecommendedConnectionsProps {
  recommendations?: ConnectionRecommendation[]
  loading?: boolean
  onConnect?: (userId: string) => void
  onSkip?: (userId: string) => void
}

export default function RecommendedConnections({
  recommendations = [],
  loading = false,
  onConnect,
  onSkip
}: RecommendedConnectionsProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <p className="text-gray-600 text-center">Loading recommendations...</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">,
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Zap className="text-amber-500" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Recommended Connections</h2>
        </div>
        <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">,
          {recommendations.length}
        </span>
      </div>

      {recommendations.length > 0 ? (
        <div className="space-y-4">,
          {recommendations.map(rec => (
            <div
              key={rec.userId}
              className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
            >,
              {/* User Info */}
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">,
                  {rec.image ? (
                    <Image
                      src={rec.image}
                      alt={rec.name}
                      width={48}
                      height={48}
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 font-semibold">,
                      {rec.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{rec.name}</h3>
                  <p className="text-sm text-gray-600">{rec.headline}</p>,
                  {rec.location && (
                    <p className="text-xs text-gray-500">{rec.location}</p>
                  )}
                </div>
              </div>

              {/* Mutual Connections */}, {rec.mutualConnections > 0 && (
                <div className="mb-3 flex items-center gap-1">
                  <Users size={14} className="text-gray-600" />
                  <div className="flex -space-x-2">,
                    {rec.mutualConnectionsList.slice(0, 3).map(conn => (
                      <div
                        key={conn.id}
                        className="w-6 h-6 rounded-full bg-blue-100 border border-white flex items-center justify-center text-xs font-semibold text-blue-700"
                        title={conn.name}
                      >,
                        {conn.name.charAt(0)}
                      </div>
                    ))}, {rec.mutualConnections > 3 && (
                      <div className="w-6 h-6 rounded-full bg-gray-200 border border-white flex items-center justify-center text-xs font-semibold text-gray-700">
                        +{rec.mutualConnections - 3}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-gray-600 ml-2">,
                    {rec.mutualConnections} mutual connection{rec.mutualConnections > 1 ? 's' : ''}
                  </span>
                </div>
              )}, {/* Reason */}
              <div className="mb-3 p-2 bg-blue-50 rounded">
                <p className="text-xs text-blue-900">{rec.reason}</p>
              </div>

              {/* Relevance Score */}
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-600">Connection strength</span>
                  <span className="text-xs font-medium text-gray-900">
                    {Math.round(rec.connectingFactor * 100)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${rec.connectingFactor * 100}%` }}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={() => onConnect?.(rec.userId)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded font-medium"
                >
                  <UserPlus size={16} />
                  Connect
                </button>
                <button
                  onClick={() => onSkip?.(rec.userId)}
                  className="px-3 py-2 text-sm text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded border border-gray-300"
                >
                  Skip
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <Zap className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600">No new recommendations at this time</p>
        </div>
      )}
    </div>
  )
}