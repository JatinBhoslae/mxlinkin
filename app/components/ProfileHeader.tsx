'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  MapPin,
  Mail,
  Phone,
  Linkedin,
  Globe,
  Share2,
  MoreVertical,
  Edit3,
  MessageCircle,
  UserPlus,
  Download,
  Star
} from 'lucide-react'
import {
  calculateProfileCompleteness,
  getCompletenessLevel,
  formatViewCount,
  calculateProfileBadges
} from '@/lib/profile-utils'

interface ProfileHeaderProps {
  profile: {
    id: string
    headline?: string
    about?: string
    location?: string
    photoUrl?: string
    customUrl?: string,
    user: {
      id: string
      name?: string
      email?: string
      image?: string
    }
    experiences?: any[]
    educations?: any[]
    skills?: any[]
    certifications?: any[]
    publications?: any[]
    projects?: any[]
  }
  isOwnProfile?: boolean
  viewCount?: number
  connectionCount?: number
  recommendationCount?: number
  onEdit?: () => void
  onConnect?: () => void
  onMessage?: () => void
}

export default function ProfileHeader({
  profile,
  isOwnProfile = false,
  viewCount = 0,
  connectionCount = 0,
  recommendationCount = 0,
  onEdit,
  onConnect,
  onMessage
}: ProfileHeaderProps) {
  const [showMenu, setShowMenu] = useState(false)

  const completeness = calculateProfileCompleteness(profile)
  const completenessLevel = getCompletenessLevel(completeness.percentage)
  const badges = calculateProfileBadges(profile)

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Banner */}
      <div className="h-32 bg-gradient-to-r from-blue-500 to-blue-600" />

      {/* Content */}
      <div className="px-6 pb-6">
        {/* Profile Info Container */}
        <div className="flex flex-col md:flex-row gap-6 -mt-16 mb-6">
          {/* Profile Photo */}
          <div className="flex-shrink-0">
            <div className="relative w-32 h-32 rounded-full border-4 border-white bg-gray-200 overflow-hidden shadow-lg">
              {profile.photoUrl || profile.user.image ? (
                <Image
                  src={profile.photoUrl || profile.user.image || ''}
                  alt={profile.user.name || 'Profile'}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 text-4xl font-semibold">
                  {profile.user.name?.charAt(0) || '?'}
                </div>
              )}
            </div>
          </div>

          {/* Profile Details */}
          <div className="flex-1 pt-4">
            {/* Name and Title */}
            <div className="mb-4">
              <h1 className="text-3xl font-bold text-gray-900">{profile.user.name}</h1>
              {profile.headline && (
                <p className="text-lg text-gray-600 mt-1">{profile.headline}</p>
              )}
            </div>

            {/* Location and Contact */}
            <div className="flex flex-wrap gap-4 mb-4 text-sm text-gray-600">
              {profile.location && (
                <div className="flex items-center gap-1">
                  <MapPin size={16} />
                  <span>{profile.location}</span>
                </div>
              )}
              {profile.user.email && (
                <div className="flex items-center gap-1">
                  <Mail size={16} />
                  <span>{profile.user.email}</span>
                </div>
              )}
            </div>

            {/* Quick Stats */}
            <div className="flex gap-6 mb-4 text-sm">
              <div>
                <span className="font-semibold text-gray-900">{connectionCount}</span>
                <span className="text-gray-600 ml-1">connections</span>
              </div>
              <div>
                <span className="font-semibold text-gray-900">{formatViewCount(viewCount)}</span>
              </div>
            </div>

            {/* Completeness Progress */}
            <div className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-semibold text-gray-700">
                  Profile {completenessLevel.level}
                </span>
                <span className="text-xs font-bold text-gray-900">{completeness.percentage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all bg-${completenessLevel.color}-600`}
                  style={{ width: `${completeness.percentage}%` }}
                />
              </div>
            </div>

            {/* Custom URL */}
            {profile.customUrl && (
              <p className="text-xs text-blue-600 mb-4">
                mxlinkin.com/in/{profile.customUrl}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-4">
            {isOwnProfile ? (
              <>
                <button
                  onClick={onEdit}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
                >
                  <Edit3 size={16} />
                  Edit Profile
                </button>
                <button className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium text-sm">
                  <Download size={16} />
                  Download PDF
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onConnect}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
                >
                  <UserPlus size={16} />
                  Connect
                </button>
                <button
                  onClick={onMessage}
                  className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium text-sm"
                >
                  <MessageCircle size={16} />
                  Message
                </button>
              </>
            )}
            <button className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium text-sm">
              <Share2 size={16} />
              Share
            </button>
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="flex items-center justify-center w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                <MoreVertical size={16} />
              </button>
              {showMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                  <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    Save profile
                  </button>
                  <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    Report profile
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* About Section */}
        {profile.about && (
          <div className="mb-6 pb-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">About</h2>
            <p className="text-gray-700 line-clamp-4">{profile.about}</p>
          </div>
        )}

        {/* Badges Section */}
        {badges.length > 0 && (
          <div className="mb-6 pb-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Badges</h2>
            <div className="flex flex-wrap gap-3">
              {badges.map(badge => (
                <div
                  key={badge.id}
                  className="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg"
                >
                  <span className="text-lg">{badge.icon}</span>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{badge.name}</p>
                    <p className="text-xs text-gray-600">{badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">{connectionCount}</p>
            <p className="text-xs text-gray-600 mt-1">Connections</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">{formatViewCount(viewCount)}</p>
            <p className="text-xs text-gray-600 mt-1">Views</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">{recommendationCount}</p>
            <p className="text-xs text-gray-600 mt-1">Recommendations</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <p className="text-2xl font-bold text-gray-900">
              {profile.skills?.length || 0}
            </p>
            <p className="text-xs text-gray-600 mt-1">Skills</p>
          </div>
        </div>
      </div>
    </div>
  )
}