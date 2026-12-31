'use client'
/* eslint-disable @next/next/no-img-element */

import { useState } from 'react'
import { MapPin, Calendar, Mail, Phone, Link as LinkIcon, Edit, Camera } from 'lucide-react'
import Link from 'next/link'
import { PremiumBadge } from '@/components/PremiumGate'

interface ProfileCardProps {
  user: {
    id: string
    name: string
    email: string
    image?: string
    headline?: string
    location?: string
    phone?: string
    website?: string
    bio?: string
    joinedAt: string
  }
  isOwnProfile?: boolean
  stats?: {
    connections: number
    followers: number
    posts: number
  }
}

export function ProfileCard({ user, isOwnProfile = false, stats }: ProfileCardProps) {
  const [showFullBio, setShowFullBio] = useState(false)
  
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {/* Cover Photo */}
      <div className="h-32 bg-gradient-to-r from-blue-500 to-blue-600 relative">
        {isOwnProfile && (
          <button className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full backdrop-blur-sm">
            <Camera className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Profile Info */}
      <div className="px-6 pb-6">
        {/* Avatar */}
        <div className="relative -mt-16 mb-4">
          <div className="w-32 h-32 rounded-full bg-gray-200 border-4 border-white overflow-hidden">
            {user.image ? (
              <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-500 text-white text-4xl font-semibold">
                {user.name.charAt(0)}
              </div>
            )}
          </div>
          {isOwnProfile && (
            <button className="absolute bottom-0 right-0 bg-white border border-gray-300 hover:bg-gray-50 p-2 rounded-full shadow-sm">
              <Camera className="h-4 w-4 text-gray-600" />
            </button>
          )}
        </div>

        {/* Name and Headline */}
        <div className="mb-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
                <PremiumBadge />
              </div>
              {user.headline && (
                <p className="text-lg text-gray-700 mt-1">{user.headline}</p>
              )}
            </div>
            {isOwnProfile && (
              <Link
                href="/profile/edit"
                className="flex items-center gap-2 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-full border border-blue-600"
              >
                <Edit className="h-4 w-4" />
                Edit
              </Link>
            )}
          </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-2 mb-4 text-sm text-gray-600">
          {user.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span>{user.location}</span>
            </div>
          )}
          {user.email && (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <span>{user.email}</span>
            </div>
          )}
          {user.phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              <span>{user.phone}</span>
            </div>
          )}
          {user.website && (
            <div className="flex items-center gap-2">
              <LinkIcon className="h-4 w-4" />
              <a href={user.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                {user.website}
              </a>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span>Joined {formatDate(user.joinedAt)}</span>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="flex items-center gap-6 py-4 border-y border-gray-200 mb-4">
            <div className="text-center">
              <div className="text-xl font-semibold text-gray-900">{stats.connections}</div>
              <div className="text-sm text-gray-600">Connections</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-semibold text-gray-900">{stats.followers}</div>
              <div className="text-sm text-gray-600">Followers</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-semibold text-gray-900">{stats.posts}</div>
              <div className="text-sm text-gray-600">Posts</div>
            </div>
          </div>
        )}

        {/* Bio/About */}
        {user.bio && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-2">About</h2>
            <p className={`text-gray-700 ${!showFullBio && user.bio.length > 200 ? 'line-clamp-3' : ''}`}>
              {user.bio}
            </p>
            {user.bio.length > 200 && (
              <button
                onClick={() => setShowFullBio(!showFullBio)}
                className="text-blue-600 hover:underline text-sm mt-2"
              >
                {showFullBio ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
        )}

        {/* Action Buttons (if not own profile) */}
        {!isOwnProfile && (
          <div className="flex gap-3 mt-4">
            <button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-semibold">
              Connect
            </button>
            <button className="flex-1 border border-blue-600 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-full font-semibold">
              Message
            </button>
            <button className="border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-full">
              More
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
