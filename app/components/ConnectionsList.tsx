'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { Users, UserPlus, MessageCircle, MoreVertical, X } from 'lucide-react'
import { Connection, formatConnection } from '@/lib/networking-utils'

interface ConnectionsListProps {
  connections?: Connection[]
  loading?: boolean
  onConnect?: (userId: string) => void
  onMessage?: (userId: string) => void
  onRemove?: (connectionId: string) => void
  sortBy?: 'name' | 'mutual' | 'recent'
}

export default function ConnectionsList({
  connections = [],
  loading = false,
  onConnect,
  onMessage,
  onRemove,
  sortBy = 'recent'
}: ConnectionsListProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const filtered = connections.filter(conn =>
    conn.connectedUser.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conn.connectedUser.headline.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.connectedUser.name.localeCompare(b.connectedUser.name)
      case 'mutual':
        return (b.mutualConnections || 0) - (a.mutualConnections || 0)
      case 'recent':
        return new Date(b.connectedAt).getTime() - new Date(a.connectedAt).getTime()
      default:
        return 0
    }
  })

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <p className="text-gray-600 text-center">Loading connections...</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">,
      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <input
          type="text"
          placeholder="Search connections..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Connections Grid */}, {sorted.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">,
          {sorted.map(conn => (
            <div
              key={conn.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow"
            >,
              {/* Connection Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex gap-3 flex-1">
                  <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">,
                    {conn.connectedUser.image ? (
                      <Image
                        src={conn.connectedUser.image}
                        alt={conn.connectedUser.name}
                        width={48}
                        height={48}
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-300 text-gray-600 font-semibold">,
                        {conn.connectedUser.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">,
                      {conn.connectedUser.name}
                    </h3>
                    <p className="text-xs text-gray-600 line-clamp-2">,
                      {conn.connectedUser.headline}
                    </p>
                  </div>
                </div>
                <button className="p-1 text-gray-500 hover:text-gray-700 rounded hover:bg-gray-100">
                  <MoreVertical size={16} />
                </button>
              </div>

              {/* Location */}, {conn.connectedUser.location && (
                <p className="text-xs text-gray-600 mb-3">{conn.connectedUser.location}</p>
              )}, {/* Mutual Connections Badge */}, {conn.mutualConnections && conn.mutualConnections > 0 && (
                <div className="mb-3">
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">,
                    {conn.mutualConnections} mutual connection{conn.mutualConnections > 1 ? 's' : ''}
                  </span>
                </div>
              )}, {/* Connected Date */}
              <p className="text-xs text-gray-500 mb-3">
                Connected {new Date(conn.connectedAt).toLocaleDateString()}
              </p>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={() => onMessage?.(conn.connectedUserId)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded border border-gray-300"
                >
                  <MessageCircle size={16} />
                  Message
                </button>
                <button
                  onClick={() => onRemove?.(conn.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded border border-gray-300"
                >
                  <X size={16} />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <Users className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-600 mb-4">,
            {searchTerm ? 'No connections match your search' : 'No connections yet'}
          </p>,
          {!searchTerm && (
            <button className="text-blue-600 hover:text-blue-700 font-medium text-sm">
              Start building your network
            </button>
          )}
        </div>
      )}, {/* Results Count */}, {sorted.length > 0 && (
        <p className="text-sm text-gray-600 text-center">
          Showing {sorted.length} of {connections.length} connections
        </p>
      )}
    </div>
  )
}