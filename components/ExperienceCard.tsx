'use client'

import { Briefcase, Edit, Trash2 } from 'lucide-react'
import { useState } from 'react'

interface ExperienceCardProps {
  experience: {
    id: string
    title: string
    company: string
    location?: string
    employmentType?: string
    startDate: string
    endDate?: string | null
    current: boolean
    description?: string
  }
  isOwnProfile?: boolean
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
}

export function ExperienceCard({ experience, isOwnProfile = false, onEdit, onDelete }: ExperienceCardProps) {
  const [showFullDescription, setShowFullDescription] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
  }

  const getDuration = () => {
    const start = new Date(experience.startDate)
    const end = experience.current ? new Date() : experience.endDate ? new Date(experience.endDate) : new Date()
    
    const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
    const years = Math.floor(months / 12)
    const remainingMonths = months % 12
    
    if (years === 0) {
      return `${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`
    } else if (remainingMonths === 0) {
      return `${years} ${years === 1 ? 'year' : 'years'}`
    } else {
      return `${years} ${years === 1 ? 'year' : 'years'} ${remainingMonths} ${remainingMonths === 1 ? 'month' : 'months'}`
    }
  }

  return (
    <div className="flex gap-4 py-4 border-b border-gray-200 last:border-b-0">
      {/* Company Logo Placeholder */}
      <div className="flex-shrink-0">
        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
          <Briefcase className="h-6 w-6 text-gray-500" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">{experience.title}</h3>
            <p className="text-gray-700">{experience.company}</p>
            <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
              <span>
                {formatDate(experience.startDate)} - {experience.current ? 'Present' : experience.endDate ? formatDate(experience.endDate) : 'Present'}
              </span>
              <span>·</span>
              <span>{getDuration()}</span>
            </div>
            {experience.location && (
              <p className="text-sm text-gray-600 mt-1">{experience.location}</p>
            )}
            {experience.employmentType && (
              <p className="text-sm text-gray-600">{experience.employmentType}</p>
            )}
          </div>

          {/* Edit/Delete Menu */}
          {isOwnProfile && (
            <div className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="text-gray-600 hover:bg-gray-100 p-2 rounded-full"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                </svg>
              </button>
              
              {showMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-10">
                  <button
                    onClick={() => {
                      setShowMenu(false)
                      onEdit?.(experience.id)
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false)
                      onDelete?.(experience.id)
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Description */}
        {experience.description && (
          <div className="mt-3">
            <p className={`text-gray-700 text-sm ${!showFullDescription && experience.description.length > 200 ? 'line-clamp-3' : ''}`}>
              {experience.description}
            </p>
            {experience.description.length > 200 && (
              <button
                onClick={() => setShowFullDescription(!showFullDescription)}
                className="text-blue-600 hover:underline text-sm mt-1"
              >
                {showFullDescription ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
