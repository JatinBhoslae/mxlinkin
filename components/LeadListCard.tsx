'use client'

import { MoreHorizontal, Edit, Trash } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface LeadListProps {
  id: string
  name: string
  description?: string
  leadCount: number
  isShared: boolean
  createdAt: string
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
}

export function LeadListCard({
  id,
  name,
  description,
  leadCount,
  isShared,
  createdAt,
  onEdit,
  onDelete,
}: LeadListProps) {
  const [showMenu, setShowMenu] = useState(false)

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{name}</h3>
          {description && (
            <p className="text-sm text-gray-600 mt-1">{description}</p>
          )}
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
              {onEdit && (
                <button
                  onClick={() => {
                    onEdit(id)
                    setShowMenu(false)
                  }}
                  className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                >
                  <Edit className="h-4 w-4" />
                  <span>Edit</span>
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => {
                    onDelete(id)
                    setShowMenu(false)
                  }}
                  className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 flex items-center space-x-2"
                >
                  <Trash className="h-4 w-4" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="space-y-2 mb-4 text-sm text-gray-600">
        <div className="flex justify-between">
          <span>{leadCount} leads</span>
          {isShared && (
            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
              Shared
            </span>
          )}
        </div>
        <div className="text-xs text-gray-500">
          Created {new Date(createdAt).toLocaleDateString()}
        </div>
      </div>

      {/* Action */}
      <Link href={`/sales/leads?listId=${id}`}>
        <button className="w-full bg-blue-600 text-white px-4 py-2 rounded font-medium hover:bg-blue-700 transition text-sm">
          View List →
        </button>
      </Link>
    </div>
  )
}
