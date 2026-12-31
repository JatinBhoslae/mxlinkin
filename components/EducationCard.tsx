'use client'

import { GraduationCap, Edit, Trash2 } from 'lucide-react'
import { useState } from 'react'

interface EducationCardProps {
  education: {
    id: string
    school: string
    degree?: string
    fieldOfStudy?: string
    startDate: string
    endDate?: string | null
    grade?: string
    activities?: string
    description?: string
  }
  isOwnProfile?: boolean
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
}

export function EducationCard({ education, isOwnProfile = false, onEdit, onDelete }: EducationCardProps) {
  const [showFullDescription, setShowFullDescription] = useState(false)
  const [showMenu, setShowMenu] = useState(false)

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { year: 'numeric' })
  }

  return (
    <div className="flex gap-4 py-4 border-b border-gray-200 last:border-b-0">
      {/* School Logo Placeholder */}
      <div className="flex-shrink-0">
        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
          <GraduationCap className="h-6 w-6 text-gray-500" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900">{education.school}</h3>
            {education.degree && education.fieldOfStudy && (
              <p className="text-gray-700">
                {education.degree}, {education.fieldOfStudy}
              </p>
            )}
            {education.degree && !education.fieldOfStudy && (
              <p className="text-gray-700">{education.degree}</p>
            )}
            {!education.degree && education.fieldOfStudy && (
              <p className="text-gray-700">{education.fieldOfStudy}</p>
            )}
            <p className="text-sm text-gray-600 mt-1">
              {formatDate(education.startDate)} - {education.endDate ? formatDate(education.endDate) : 'Present'}
            </p>
            {education.grade && (
              <p className="text-sm text-gray-600">Grade: {education.grade}</p>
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
                      onEdit?.(education.id)
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false)
                      onDelete?.(education.id)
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

        {/* Activities */}
        {education.activities && (
          <p className="text-sm text-gray-700 mt-2">
            <span className="font-medium">Activities and societies:</span> {education.activities}
          </p>
        )}

        {/* Description */}
        {education.description && (
          <div className="mt-3">
            <p className={`text-gray-700 text-sm ${!showFullDescription && education.description.length > 200 ? 'line-clamp-3' : ''}`}>
              {education.description}
            </p>
            {education.description.length > 200 && (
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
