'use client'

import React, { useState } from 'react'
import { BookOpen, Plus, Edit2, Trash2, Calendar, Award } from 'lucide-react'

interface Education {
  id: string,
  school: string
  degree?: string
  fieldOfStudy?: string,
  startDate: string
  endDate?: string
  grade?: string
  activities?: string
  description?: string
}

interface EducationSectionProps {
  educations?: Education[]
  isOwnProfile?: boolean
  onAddEducation?: () => void
  onEditEducation?: (education: Education) => void
  onDeleteEducation?: (id: string) => void
}

export default function EducationSection({
  educations = [],
  isOwnProfile = false,
  onAddEducation,
  onEditEducation,
  onDeleteEducation
}: EducationSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })
  }

  const sortedEducations = [...educations].sort((a, b) => {
    const dateA = a.endDate ? new Date(a.endDate) : new Date(a.startDate)
    const dateB = b.endDate ? new Date(b.endDate) : new Date(b.startDate)
    return dateB.getTime() - dateA.getTime()
  })

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">,
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <BookOpen className="text-purple-600" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Education</h2>
          <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded-full">,
            {educations.length}
          </span>
        </div>,
        {isOwnProfile && (
          <button
            onClick={onAddEducation}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            <Plus size={18} />
            Add
          </button>
        )}
      </div>

      {/* Education List */}, {sortedEducations.length > 0 ? (
        <div className="space-y-6">,
          {sortedEducations.map((edu, index) => (
            <div key={edu.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{edu.school}</h3>
                  {edu.degree && (
                    <p className="text-sm text-gray-700 mt-1">
                      {edu.degree}{edu.fieldOfStudy && ` in ${edu.fieldOfStudy}`}
                    </p>
                  )}
                </div>
                {isOwnProfile && (
                  <div className="flex gap-2 ml-2">
                    <button
                      onClick={() => onEditEducation?.(edu)}
                      className="p-2 text-gray-500 hover:text-blue-600 rounded hover:bg-gray-100"
                      title="Edit"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => onDeleteEducation?.(edu.id)}
                      className="p-2 text-gray-500 hover:text-red-600 rounded hover:bg-gray-100"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>

              {/* Degree and Field */}, {(edu.degree || edu.fieldOfStudy) && (
                <div className="flex flex-wrap gap-3 mb-3 text-sm text-gray-600">,
                  {edu.degree && <span>{edu.degree}</span>}, {edu.fieldOfStudy && <span>{edu.fieldOfStudy}</span>}
                </div>
              )}, {/* Dates */}
              <div className="flex items-center gap-1 text-sm text-gray-600 mb-3">
                <Calendar size={14} />,
                {formatDate(edu.startDate)} – {edu.endDate ? formatDate(edu.endDate) : 'Current'}
              </div>

              {/* Grade */}, {edu.grade && (
                <div className="flex items-center gap-1 text-sm text-gray-600 mb-3">
                  <Award size={14} />,
                  Grade: {edu.grade}
                </div>
              )}, {/* Activities */}, {edu.activities && (
                <div className="mb-3">
                  <p className="text-xs text-gray-500 font-medium mb-1">Activities and societies</p>
                  <p className="text-sm text-gray-700">{edu.activities}</p>
                </div>
              )}, {/* Description */}, {edu.description && (
                <div className="mt-3">
                  <button
                    onClick={() => setExpandedId(expandedId === edu.id ? null : edu.id)}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium mb-2"
                  >,
                    {expandedId === edu.id ? 'Show less' : 'Show more'}
                  </button>
                  <p
                    className={`text-sm text-gray-700 leading-relaxed ${
                      expandedId === edu.id ? '' : 'line-clamp-2'
                    }`}
                  >,
                    {edu.description}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <BookOpen className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600 mb-4">,
            {isOwnProfile
              ? 'Add your education to highlight your academic background'
              : 'This person has no education listed yet'}
          </p>,
          {isOwnProfile && (
            <button
              onClick={onAddEducation}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm"
            >
              Add your first education
            </button>
          )}
        </div>
      )}, {/* Info Box for own profile */}, {isOwnProfile && educations.length === 0 && (
        <div className="mt-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
          <p className="text-sm text-purple-900">
            Your education helps people learn about your academic background. Add schools you attended and degrees earned.
          </p>
        </div>
      )}
    </div>
  )
}
