'use client'

import React, { useState } from 'react'
import { Edit2, Plus, X } from 'lucide-react'

export interface Volunteer {
  id: string,
  cause: string,
  role: string,
  organization: string
  description?: string,
  startDate: string
  endDate?: string
}

interface VolunteerSectionProps {
  volunteer: Volunteer[]
  onEdit?: (item: Volunteer) => void
  onAdd?: () => void
  onDelete?: (id: string) => void
  isEditable?: boolean
}

export function VolunteerSection({
  volunteer,
  onEdit,
  onAdd,
  onDelete,
  isEditable = false
}: VolunteerSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const formatDateRange = (start: string, end?: string) => {
    const startDate = new Date(start).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short'
    })
    const endDate = end
      ? new Date(end).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
      : 'Present'
    return `${startDate} - ${endDate}`
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Volunteer Experience</h2>
        {isEditable && (
          <button
            onClick={onAdd}
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        )}
      </div>

      {volunteer.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500 mb-4">No volunteer experience yet</p>
          {isEditable && (
            <button
              onClick={onAdd}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Add volunteer experience
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {volunteer.map(item => (
            <div key={item.id} className="border-b border-gray-200 pb-4 last:border-b-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    <h3 className="font-semibold text-gray-900">{item.role}</h3>
                    <span className="text-sm text-gray-500">at {item.organization}</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    Cause: <span className="font-medium">{item.cause}</span>
                  </p>
                  <p className="text-xs text-gray-500 mt-1">{formatDateRange(item.startDate, item.endDate)}</p>

                  {item.description && (
                    <div className="mt-2">
                      <button
                        onClick={() =>
                          setExpandedId(expandedId === item.id ? null : item.id)
                        }
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >
                        {expandedId === item.id ? 'Show less' : 'Show more'}
                      </button>
                      {expandedId === item.id && (
                        <p className="text-sm text-gray-600 mt-2">{item.description}</p>
                      )}
                    </div>
                  )}
                </div>

                {isEditable && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEdit?.(item)}
                      className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete?.(item.id)}
                      className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Delete"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
