'use client'
/* eslint-disable @next/next/no-img-element */

// QA remediation: connection and message action handling.
import { UserPlus, MessageSquare, MoreHorizontal } from 'lucide-react'
import { useState } from 'react'
import Link from 'next/link'

interface ConnectionCardProps {
  connection: {
    id: string
    name: string
    image?: string
    headline?: string
    location?: string
    mutualConnections?: number
    isConnected?: boolean
    pending?: boolean
  }
  onConnect?: (id: string) => void
  onMessage?: (id: string) => void
  onRemove?: (id: string) => void
}

// QA remediation (ConnectionCard): connection and message action handling.
export function ConnectionCard({ connection, onConnect, onMessage, onRemove }: ConnectionCardProps) {
  const [showMenu, setShowMenu] = useState(false)
  const [isConnected, setIsConnected] = useState(connection.isConnected || false)

  // QA remediation (handleConnect): connection and message action handling.
  const handleConnect = () => {
    if (connection.pending !== undefined) { onConnect?.(connection.id); return }
    setIsConnected(true)
    onConnect?.(connection.id)
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex flex-col items-center text-center">
        {/* Avatar */}
        <Link href={`/profiles/${connection.id}`} className="mb-4">
          <div className="w-20 h-20 rounded-full bg-gray-200 overflow-hidden">
            {connection.image ? (
              <img
                src={connection.image}
                alt={connection.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-500 text-white text-2xl font-semibold">
                {connection.name.charAt(0)}
              </div>
            )}
          </div>
        </Link>

        {/* Name and Headline */}
        <Link href={`/profiles/${connection.id}`} className="mb-2">
          <h3 className="font-semibold text-gray-900 hover:underline">{connection.name}</h3>
        </Link>
        {connection.headline && (
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">{connection.headline}</p>
        )}

        {/* Location */}
        {connection.location && (
          <p className="text-xs text-gray-500 mb-3">{connection.location}</p>
        )}

        {/* Mutual Connections */}
        {connection.mutualConnections && connection.mutualConnections > 0 && (
          <p className="text-xs text-gray-600 mb-4">
            {connection.mutualConnections} mutual connection{connection.mutualConnections > 1 ? 's' : ''}
          </p>
        )}

        {/* Action Buttons */}
        <div className="w-full space-y-2">
          {(connection.pending !== undefined ? connection.isConnected : isConnected) ? (
            <>
              <button
                onClick={() => onMessage?.(connection.id)}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-semibold"
              >
                <MessageSquare className="h-4 w-4" />
                Message
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="w-full border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-full font-semibold flex items-center justify-center gap-2"
                >
                  <MoreHorizontal className="h-4 w-4" />
                  More
                </button>
                {showMenu && (
                  <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-10">
                    <Link
                      href={`/profiles/${connection.id}`}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      View Profile
                    </Link>
                    {onRemove && <button
                      onClick={() => {
                        setShowMenu(false)
                        onRemove?.(connection.id)
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      Remove Connection
                    </button>}
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              onClick={handleConnect}
              disabled={connection.pending || !onConnect}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-semibold"
            >
              <UserPlus className="h-4 w-4" />
              {connection.pending ? 'Pending' : 'Connect'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
