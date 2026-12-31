'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { Heart, MapPin, Briefcase, DollarSign, Clock, Share2 } from 'lucide-react'
import {
  formatSalaryRange,
  formatDaysSince,
  calculateSkillMatch
} from '@/lib/jobs-utils'

interface JobCardProps {
  job: {
    id: string
    title: string
    company: string
    location: string | null
    employmentType: string
    jobType: string
    description: string | null
    salaryMin: number | null
    salaryMax: number | null
    salaryCurrency?: string
    requiredSkills: string[]
    createdAt: string
    poster?: {
      id: string
      name: string | null
      image: string | null
    }
    applicationCount?: number
    userApplicationStatus?: string | null
  }
  userSkills?: string[]
  isSaved?: boolean
  onSave?: (jobId: string) => void
  showStats?: boolean
}

export default function JobCard({
  job,
  userSkills = [],
  isSaved = false,
  onSave,
  showStats = false
}: JobCardProps) {
  const [saving, setSaving] = useState(false)
  const [sharing, setSharing] = useState(false)

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (saving) return
    
    setSaving(true)
    try {
      if (onSave) {
        onSave(job.id)
      }
    } finally {
      setSaving(false)
    }
  }
  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault()
    if (sharing) return
    
    setSharing(true)
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${job.title} at ${job.company}`,
          text: `Check out this job opportunity: ${job.title}`,
          url: `/jobs/${job.id}`
        })
      } else {
        // Fallback: copy to clipboard
        const url = `${window.location.origin}/jobs/${job.id}`
        await navigator.clipboard.writeText(url)
        alert('Job link copied to clipboard!')
      }
    } catch (error) {
      console.error('Share failed:', error)
    } finally {
      setSharing(false)
    }
  }
  const skillMatch = userSkills.length > 0 ? calculateSkillMatch(userSkills, job.requiredSkills) : null
  const skillMatchPercentage = skillMatch?.matchPercentage ?? 0
  const matchedSkills = skillMatch?.matched ?? []

  const getStatusColor = () => {
    switch (job.userApplicationStatus) {
      case 'APPLIED':
      case 'REVIEWED':
        return 'bg-blue-50 border-blue-200'
      case 'SHORTLISTED':
        return 'bg-green-50 border-green-200'
      case 'ACCEPTED':
        return 'bg-emerald-50 border-emerald-200'
      case 'REJECTED':
        return 'bg-red-50 border-red-200'
      default:
        return 'bg-white border-gray-200'
    }
  }

  return (
    <Link href={`/jobs/${job.id}`}>
      <div
        className={`border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer ${getStatusColor()}`}
      >
        {/* Header with title and actions */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 hover:text-blue-600">
              {job.title}
            </h3>
            <p className="text-gray-600 text-sm">{job.company}</p>
          </div>
          <div className="flex gap-2 ml-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              aria-label={isSaved ? 'Remove from saved' : 'Save job'}
            >
              <Heart
                size={20}
                className={isSaved ? 'fill-red-500 text-red-500' : 'text-gray-400'}
              />
            </button>
            <button
              onClick={handleShare}
              disabled={sharing}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              aria-label="Share job"
            >
              <Share2 size={20} className="text-gray-400" />
            </button>
          </div>
        </div>

        {/* Application status badge */}
        {job.userApplicationStatus && (
          <div className="mb-4">
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                job.userApplicationStatus === 'APPLIED'
                  ? 'bg-blue-100 text-blue-800'
                  : job.userApplicationStatus === 'SHORTLISTED'
                    ? 'bg-green-100 text-green-800'
                    : job.userApplicationStatus === 'ACCEPTED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-800'
              }`}
            >
              {job.userApplicationStatus}
            </span>
          </div>
        )}
        {/* Job details */}
        <div className="grid grid-cols-2 gap-3 mb-4 text-sm text-gray-600">
          {job.location && (
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-gray-400" />
              <span>{job.location}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Briefcase size={16} className="text-gray-400" />
            <span>{job.employmentType.replace(/_/g, ' ')}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-gray-400" />
            <span>{formatDaysSince(job.createdAt)}</span>
          </div>
          {job.jobType && (
            <div className="flex items-center gap-2">
              <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                {job.jobType}
              </span>
            </div>
          )}
        </div>

        {/* Salary */}
        {(job.salaryMin || job.salaryMax) && (
          <div className="flex items-center gap-2 mb-4 text-sm font-medium text-gray-900">
            <DollarSign size={16} className="text-green-600" />
            <span>{formatSalaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency || 'USD')}</span>
          </div>
        )}
        {/* Description */}
        {job.description && (
          <p className="text-gray-600 text-sm line-clamp-2 mb-4">
            {job.description}
          </p>
        )}
        {/* Skills match */}
        {skillMatchPercentage > 0 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-600">Skill Match</span>
              <span className="text-xs font-bold text-green-600">{skillMatchPercentage}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{ width: `${skillMatchPercentage}%` }}
              />
            </div>
            {matchedSkills.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {matchedSkills.slice(0, 3).map(skill => (
                  <span
                    key={skill}
                    className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded"
                  >
                    ✓ {skill}
                  </span>
                ))}
                {matchedSkills.length > 3 && (
                  <span className="text-xs text-gray-500 px-2 py-1">
                    +{matchedSkills.length - 3} more
                  </span>
                )}
              </div>
            )}
          </div>
        )}
        {/* Stats footer */}
        {showStats && (
          <div className="border-t pt-3 mt-4 flex justify-between text-xs text-gray-500">
            <span>{job.applicationCount || 0} applications</span>
            <span>{job.requiredSkills.length} skills required</span>
          </div>
        )}
      </div>
    </Link>
  )
}