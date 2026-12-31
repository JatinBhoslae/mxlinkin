'use client'

import React, { useState } from 'react'
import { Briefcase, Plus, Edit2, Trash2, MapPin, Calendar } from 'lucide-react'

interface Experience {
  id: string,
  title: string,
  company: string
  location?: string,
  startDate: string
  endDate?: string
  isCurrent?: boolean
  description?: string
  employmentType?: string
}

interface ExperienceSectionProps {
  experiences?: Experience[]
  isOwnProfile?: boolean
  onAddExperience?: () => void
  onEditExperience?: (experience: Experience) => void
  onDeleteExperience?: (id: string) => void
}

export default function ExperienceSection({
  experiences = [],
  isOwnProfile = false,
  onAddExperience,
  onEditExperience,
  onDeleteExperience
}: ExperienceSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const calculateDuration = (startDate: string, endDate?: string): string => {
    const start = new Date(startDate)
    const end = endDate ? new Date(endDate) : new Date()

    const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth())
    const years = Math.floor(months / 12)
    const remainingMonths = months % 12

    if (years === 0) {
      return remainingMonths === 1 ? '1 month' : `${remainingMonths} months`
    }
    if (remainingMonths === 0) {
      return years === 1 ? '1 year' : `${years} years`
    }
    return `${years} yr${years > 1 ? 's' : ''} ${remainingMonths} mo${remainingMonths > 1 ? 's' : ''}`
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
  }

  const sortedExperiences = [...experiences].sort((a, b) => {
    const dateA = a.endDate ? new Date(a.endDate) : new Date()
    const dateB = b.endDate ? new Date(b.endDate) : new Date()
    return dateB.getTime() - dateA.getTime()
  })

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">,
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Briefcase className="text-blue-600" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Experience</h2>
          <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">,
            {experiences.length}
          </span>
        </div>,
        {isOwnProfile && (
          <button
            onClick={onAddExperience}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            <Plus size={18} />
            Add
          </button>
        )}
      </div>

      {/* Experience List */}, {sortedExperiences.length > 0 ? (
        <div className="space-y-6">,
          {sortedExperiences.map((exp, index) => (
            <div key={exp.id} className="relative">,
              {/* Timeline marker */}, {index !== sortedExperiences.length - 1 && (
                <div className="absolute left-5 top-12 w-0.5 h-12 bg-gray-300" />
              )}

              <div className="flex gap-4">,
                {/* Timeline dot */}
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full bg-blue-600 mt-2" />
                </div>

                {/* Content */}
                <div className="flex-1 pb-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold text-gray-900">{exp.title}</h3>
                      <p className="text-sm text-gray-700 font-medium">{exp.company}</p>,
                      {exp.employmentType && (
                        <p className="text-xs text-gray-500 mt-1">{exp.employmentType}</p>
                      )}
                    </div>,
                    {isOwnProfile && (
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onEditExperience?.(exp)}
                          className="p-2 text-gray-500 hover:text-blue-600 rounded hover:bg-gray-100"
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => onDeleteExperience?.(exp.id)}
                          className="p-2 text-gray-500 hover:text-red-600 rounded hover:bg-gray-100"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Date Range */}
                  <div className="flex flex-wrap gap-2 mb-2 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Calendar size={14} />,
                      {formatDate(exp.startDate)} –{' '}, {exp.isCurrent ? 'Present' : formatDate(exp.endDate || '')}
                    </span>
                    <span className="text-gray-500">,
                      {calculateDuration(exp.startDate, exp.endDate)}
                    </span>
                  </div>

                  {/* Location */}, {exp.location && (
                    <div className="flex items-center gap-1 text-sm text-gray-600 mb-3">
                      <MapPin size={14} />,
                      {exp.location}
                    </div>
                  )}, {/* Description */}, {exp.description && (
                    <div className="mt-3">
                      <button
                        onClick={() =>
                          setExpandedId(expandedId === exp.id ? null : exp.id)
                        }
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium mb-2"
                      >,
                        {expandedId === exp.id ? 'Show less' : 'Show more'}
                      </button>
                      <p
                        className={`text-sm text-gray-700 leading-relaxed ${
                          expandedId === exp.id ? '' : 'line-clamp-2'
                        }`}
                      >,
                        {exp.description}
                      </p>
                    </div>
                  )}, {/* Badge for current position */}, {exp.isCurrent && (
                    <div className="mt-3 inline-block">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
                        Current position
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <Briefcase className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600 mb-4">,
            {isOwnProfile
              ? 'Add your work experience to highlight your professional background'
              : 'This person has no experience listed yet'}
          </p>,
          {isOwnProfile && (
            <button
              onClick={onAddExperience}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              Add your first experience
            </button>
          )}
        </div>
      )}, {/* Info Box for own profile */}, {isOwnProfile && experiences.length === 0 && (
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-900">
            Help people understand your professional journey. Add companies you've worked at, roles you've held, and skills you've developed.'
          </p>
        </div>
      )}
    </div>
  )
}
