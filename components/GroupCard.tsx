'use client'
/* eslint-disable @next/next/no-img-element */

import { Users, Lock, Globe, Calendar } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface GroupCardProps {
  group: {
    id: string
    name: string
    description?: string | null
    visibility: 'PUBLIC' | 'PRIVATE'
    memberCount: number
    postCount?: number
    isMember?: boolean
    isPending?: boolean
    isOwner?: boolean
    createdAt?: string
    owner?: {
      id: string
      name: string | null
      image?: string | null
    }
  }
  onJoin?: (id: string) => void
  onLeave?: (id: string) => void
}

export function GroupCard({ group, onJoin, onLeave }: GroupCardProps) {
  const [isMember, setIsMember] = useState(group.isMember || false)
  const [isPending, setIsPending] = useState(group.isPending || false)

  const handleJoin = () => {
    if (group.visibility === 'PRIVATE') {
      setIsPending(true)
    } else {
      setIsMember(true)
    }
    onJoin?.(group.id)
  }

  const handleLeave = () => {
    setIsMember(false)
    setIsPending(false)
    onLeave?.(group.id)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      {/* Header with cover gradient */}
      <div className="h-20 bg-gradient-to-r from-blue-500 to-purple-600"></div>
      
      <div className="p-6 -mt-10">
        {/* Group Icon */}
        <div className="mb-4">
          <div className="w-20 h-20 bg-white rounded-lg shadow-md flex items-center justify-center border-4 border-white">
            <Users className="h-10 w-10 text-blue-600" />
          </div>
        </div>

        {/* Group Info */}
        <div className="mb-4">
          <div className="flex items-start justify-between mb-2">
            <Link href={`/groups/${group.id}`} className="flex-1">
              <h3 className="font-bold text-lg text-gray-900 hover:text-blue-600 line-clamp-2">
                {group.name}
              </h3>
            </Link>
          </div>
          
          {group.description && (
            <p className="text-sm text-gray-600 line-clamp-2 mb-3">
              {group.description}
            </p>
          )}

          {/* Group Meta */}
          <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
            <div className="flex items-center gap-1">
              {group.visibility === 'PUBLIC' ? (
                <>
                  <Globe className="h-3 w-3" />
                  <span>Public</span>
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  <span>Private</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              <span>{group.memberCount.toLocaleString()} {group.memberCount === 1 ? 'member' : 'members'}</span>
            </div>
            {group.postCount !== undefined && (
              <div className="flex items-center gap-1">
                <span>{group.postCount} {group.postCount === 1 ? 'post' : 'posts'}/week</span>
              </div>
            )}
          </div>

          {/* Owner info */}
          {group.owner && (
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                {group.owner.image ? (
                  <img src={group.owner.image} alt={group.owner.name || 'Owner'} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-500 text-white text-xs font-semibold">
                    {group.owner.name?.charAt(0) || 'U'}
                  </div>
                )}
              </div>
              <div className="text-xs text-gray-600">
                <span className="font-medium">{group.owner.name || 'Unknown'}</span> • Owner
              </div>
            </div>
          )}

          {group.createdAt && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Calendar className="h-3 w-3" />
              <span>Created {formatDate(group.createdAt)}</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="border-t border-gray-200 pt-4">
          {group.isOwner ? (
            <Link
              href={`/groups/${group.id}/manage`}
              className="w-full block text-center bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              Manage Group
            </Link>
          ) : isMember ? (
            <button
              onClick={handleLeave}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              Leave Group
            </button>
          ) : isPending ? (
            <button
              disabled
              className="w-full bg-gray-200 text-gray-600 px-4 py-2 rounded-full font-semibold text-sm cursor-not-allowed"
            >
              Request Pending
            </button>
          ) : (
            <button
              onClick={handleJoin}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              {group.visibility === 'PRIVATE' ? 'Request to Join' : 'Join Group'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
