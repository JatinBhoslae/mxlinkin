'use client'

import { useEffect, useState } from 'react'
import { usePresence } from '@/hooks/useSocket'

interface User {
  id: string
  name: string
  status: 'online' | 'offline' | 'away'
  lastSeen?: Date
}

export function PresenceIndicator() {
  const { subscribePresence, setPresence } = usePresence()
  const [onlineUsers, setOnlineUsers] = useState<Map<string, User>>(new Map())

  // Subscribe to presence updates
  useEffect(() => {
    const unsubscribe = subscribePresence(
      (data) => {
        // User came online
        setOnlineUsers((prev) => {
          const updated = new Map(prev)
          updated.set(data.userId, {
            id: data.userId,
            name: data.userName || data.userId,
            status: 'online',
            lastSeen: new Date(),
          })
          return updated
        })
      },
      (data) => {
        // User went offline
        setOnlineUsers((prev) => {
          const updated = new Map(prev)
          const user = updated.get(data.userId)
          if (user) {
            updated.set(data.userId, {
              ...user,
              status: 'offline',
              lastSeen: new Date(),
            })
          }
          return updated
        })
      }
    )

    // Set user as online when component mounts
    setPresence('online')

    // Cleanup: set user as offline when component unmounts
    return () => {
      unsubscribe()
      setPresence('offline')
    }
  }, [subscribePresence, setPresence])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500'
      case 'away':
        return 'bg-yellow-500'
      case 'offline':
        return 'bg-gray-400'
      default:
        return 'bg-gray-300'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online':
        return 'Online'
      case 'away':
        return 'Away'
      case 'offline':
        return 'Offline'
      default:
        return 'Unknown'
    }
  }

  return (
    <div className="w-80 bg-white rounded-lg shadow p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold">Active Members</h2>
        <span className="text-sm font-semibold text-gray-600">
          {Array.from(onlineUsers.values()).filter((u) => u.status === 'online').length} online
        </span>
      </div>

      {/* Online Users Section */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Online Now</h3>
        <div className="space-y-2">
          {Array.from(onlineUsers.values())
            .filter((u) => u.status === 'online')
            .slice(0, 10)
            .map((user) => (
              <div
                key={user.id}
                className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
              >
                <div className="relative">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className={`absolute bottom-0 right-0 w-3 h-3 ${getStatusColor(user.status)} rounded-full border-2 border-white`}></div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                  <p className="text-xs text-green-600">● Online</p>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Away Users Section */}
      {Array.from(onlineUsers.values()).filter((u) => u.status === 'away').length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Away</h3>
          <div className="space-y-2">
            {Array.from(onlineUsers.values())
              .filter((u) => u.status === 'away')
              .slice(0, 5)
              .map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
                >
                  <div className="relative">
                    <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center text-white text-sm font-bold opacity-60">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className={`absolute bottom-0 right-0 w-3 h-3 ${getStatusColor(user.status)} rounded-full border-2 border-white`}></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                    <p className="text-xs text-yellow-600">◐ Away</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Recently Seen Section */}
      {Array.from(onlineUsers.values()).filter((u) => u.status === 'offline').length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Recently Seen</h3>
          <div className="space-y-2">
            {Array.from(onlineUsers.values())
              .filter((u) => u.status === 'offline')
              .slice(0, 5)
              .map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors"
                >
                  <div className="relative">
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 text-sm font-bold opacity-60">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className={`absolute bottom-0 right-0 w-3 h-3 ${getStatusColor(user.status)} rounded-full border-2 border-white`}></div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                    {user.lastSeen && (
                      <p className="text-xs text-gray-500">
                        Last seen {new Date(user.lastSeen).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
