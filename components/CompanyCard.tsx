'use client'
/* eslint-disable @next/next/no-img-element */

import { Building2, MapPin, Users, Briefcase, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface CompanyCardProps {
  company: {
    id: string
    name: string
    tagline?: string
    description?: string
    industry?: string
    size?: string
    location?: string
    website?: string
    logo?: string
    followerCount?: number
    employeeCount?: number
    jobCount?: number
    isFollowing?: boolean
  }
  onFollow?: (id: string) => void
  onUnfollow?: (id: string) => void
}

export function CompanyCard({ company, onFollow, onUnfollow }: CompanyCardProps) {
  const [isFollowing, setIsFollowing] = useState(company.isFollowing || false)

  const handleFollow = () => {
    setIsFollowing(true)
    onFollow?.(company.id)
  }

  const handleUnfollow = () => {
    setIsFollowing(false)
    onUnfollow?.(company.id)
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      {/* Header with cover */}
      <div className="h-20 bg-gradient-to-r from-blue-600 to-indigo-700"></div>
      
      <div className="p-6 -mt-10">
        {/* Company Logo */}
        <div className="mb-4">
          <div className="w-20 h-20 bg-white rounded-lg shadow-md flex items-center justify-center border-4 border-white overflow-hidden">
            {company.logo ? (
              <img src={company.logo} alt={company.name} className="w-full h-full object-cover" />
            ) : (
              <Building2 className="h-10 w-10 text-blue-600" />
            )}
          </div>
        </div>

        {/* Company Info */}
        <div className="mb-4">
          <Link href={`/companies/${company.id}`}>
            <h3 className="font-bold text-lg text-gray-900 hover:text-blue-600 mb-1 line-clamp-1">
              {company.name}
            </h3>
          </Link>
          
          {company.tagline && (
            <p className="text-sm text-gray-600 mb-2 line-clamp-1">
              {company.tagline}
            </p>
          )}
          
          {company.description && (
            <p className="text-sm text-gray-600 line-clamp-2 mb-3">
              {company.description}
            </p>
          )}

          {/* Company Meta */}
          <div className="space-y-2 text-xs text-gray-500 mb-3">
            {company.industry && (
              <div className="flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                <span>{company.industry}</span>
              </div>
            )}
            {company.location && (
              <div className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                <span>{company.location}</span>
              </div>
            )}
            {company.size && (
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                <span>{company.size} employees</span>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 text-xs text-gray-600 mb-3 pb-3 border-b border-gray-200">
            {company.followerCount !== undefined && (
              <div>
                <span className="font-semibold">{company.followerCount.toLocaleString()}</span> followers
              </div>
            )}
            {company.jobCount !== undefined && company.jobCount > 0 && (
              <div className="flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                <span>{company.jobCount} {company.jobCount === 1 ? 'job' : 'jobs'}</span>
              </div>
            )}
          </div>

          {/* Website Link */}
          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-blue-600 hover:underline mb-3"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Visit website</span>
            </a>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          {isFollowing ? (
            <button
              onClick={handleUnfollow}
              className="w-full border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              Following
            </button>
          ) : (
            <button
              onClick={handleFollow}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              + Follow
            </button>
          )}
          {company.jobCount && company.jobCount > 0 && (
            <Link
              href={`/companies/${company.id}/jobs`}
              className="w-full block text-center border border-blue-600 hover:bg-blue-50 text-blue-600 px-4 py-2 rounded-full font-semibold text-sm transition-colors"
            >
              View Jobs
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
