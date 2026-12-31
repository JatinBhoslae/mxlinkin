'use client'

import React from 'react'
import { Users, Lock, Shield, TrendingUp } from 'lucide-react'
import Image from 'next/image'
import type { Group } from '@/lib/groups-utils'
import { calculateGroupActivityScore } from '@/lib/groups-utils'

interface GroupCardProps {
  group: Group
  onJoin?: (groupId: string) => void
  onView?: (groupId: string) => void
  isMember?: boolean
  loading?: boolean
}

export default function GroupCard({
  group,
  onJoin,
  onView,
  isMember = false,
  loading = false
}: GroupCardProps) {
  const getTypeIcon = () => {
    switch (group.type) {
      case 'private':
        return <Lock className="w-4 h-4" />
      case 'invite-only':
        return <Shield className="w-4 h-4" />
      default:
        return <Users className="w-4 h-4" />
    }
  }

  const getTypeBadgeColor = () => {
    switch (group.type) {
      case 'private':
        return 'bg-yellow-100 text-yellow-800'
      case 'invite-only':
        return 'bg-purple-100 text-purple-800'
      default:
        return 'bg-blue-100 text-blue-800'
    }
  }

  const activityScore = calculateGroupActivityScore(group)
  const isActive = activityScore > 0.5

  return (
    <div
      onClick={() => onView?.(group.id)}
      className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
    >
      {group.coverImage && (
        <div className="h-24 w-full bg-gradient-to-r from-blue-500 to-purple-600 relative">
          <Image
            src={group.coverImage ?? '/default-cover.png'}
            alt={group.name}
            fill
            className="object-cover"
          />
        </div>
      )}
      {!group.coverImage && (
        <div className="h-24 w-full bg-gradient-to-r from-blue-500 to-purple-600" />
      )}

      <div className="p-4">
        <div className="flex items-start gap-3">
          {group.image ? (
            <Image
              src={group.image ?? '/default-group.png'}
              alt={group.name}
              width={48}
              height={48}
              className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-blue-500 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
              {group.name.charAt(0)}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-gray-900 truncate">{group.name}</h3>
              {group.isVerified && (
                <span className="text-blue-600" title="Verified">
                  ✓
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 mt-1">
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${getTypeBadgeColor()}`}>
                {getTypeIcon()} {group.type.replace('-', ' ')}
              </span>

              {isActive && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                  <TrendingUp className="w-3 h-3" />
                  Active
                </span>
              )}
            </div>
          </div>
        </div>

        <p className="text-sm text-gray-600 mt-3 line-clamp-2">
          {group.description}
        </p>

        {(group.tags?.length ?? 0) > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {group.tags?.slice(0, 3).map((tag, idx) => (
              <span
                key={idx}
                className="inline-block px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
              >
                #{tag}
              </span>
            ))}
            {(group.tags?.length ?? 0) > 3 && (
              <span className="inline-block px-2 py-1 text-gray-500 text-xs">
                +{(group.tags?.length ?? 0) - 3} more
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-4 mt-4 text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            {group.memberCount.toLocaleString()} members
          </span>
          <span>{group.postCount} posts</span>
        </div>

        {!isMember && onJoin && (
          <button
            onClick={e => {
              e.stopPropagation()
              onJoin?.(group.id)
            }}
            disabled={loading}
            className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 transition-colors font-medium"
          >
            {loading ? 'Joining...' : 'Join Group'}
          </button>
        )}
        {isMember && (
          <div className="w-full mt-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-center font-medium">
            Member
          </div>
        )}
      </div>
    </div>
  )
}