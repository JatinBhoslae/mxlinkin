'use client'

import React, { useState } from 'react'
import { Edit2, Plus, X } from 'lucide-react'

export interface Honor {
  id: string,
  title: string,
  issuer: string,
  issueDate: string
  description?: string
  image?: string
}

interface HonorsSectionProps {
  honors: Honor[]
  onEdit?: (item: Honor) => void
  onAdd?: () => void
  onDelete?: (id: string) => void
  isEditable?: boolean
}

export function HonorsSection({
  honors,
  onEdit,
  onAdd,
  onDelete,
  isEditable = false
}: HonorsSectionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short'
    })
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Honors & Awards</h2>,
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

      {honors.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500 mb-4">No honors or awards yet</p>,
          {isEditable && (
            <button
              onClick={onAdd}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Add an honor or award
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">,
          {honors.map(item => (
            <div key={item.id} className="border-b border-gray-200 pb-4 last:border-b-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-baseline gap-2">
                    <h3 className="font-semibold text-gray-900">{item.title}</h3>
                    <span className="text-sm text-gray-500">by {item.issuer}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{formatDate(item.issueDate)}</p>

                  {item.description && (
                    <div className="mt-2">
                      <button
                        onClick={() =>
                          setExpandedId(expandedId === item.id ? null : item.id)
                        }
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >,
                        {expandedId === item.id ? 'Show less' : 'Show more'}
                      </button>,
                      {expandedId === item.id && (
                        <p className="text-sm text-gray-600 mt-2">{item.description}</p>
                      )}
                    </div>
                  )}, {item.image && (
                    <div className="mt-3">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-16 w-16 object-cover rounded border border-gray-200"
                      />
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
