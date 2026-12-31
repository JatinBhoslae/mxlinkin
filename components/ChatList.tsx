'use client'
/* eslint-disable @next/next/no-img-element */

import { Search } from 'lucide-react'

interface Conversation {
  id: string
  user: {
    name: string
    image?: string
    headline?: string
  }
  lastMessage: {
    text: string
    timestamp: string
    read: boolean
  }
  unreadCount?: number
}

interface ChatListProps {
  conversations: Conversation[]
  selectedId?: string
  onSelectConversation: (id: string) => void
}

export function ChatList({ conversations, selectedId, onSelectConversation }: ChatListProps) {
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m`
    if (diffHours < 24) return `${diffHours}h`
    if (diffDays < 7) return `${diffDays}d`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      {/* Search Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search messages"
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {conversations.map((conversation) => (
          <button
            key={conversation.id}
            onClick={() => onSelectConversation(conversation.id)}
            className={`w-full p-4 flex items-start gap-3 hover:bg-gray-50 border-b border-gray-100 transition-colors ${
              selectedId === conversation.id ? 'bg-blue-50' : ''
            }`}
          >
            {/* Avatar */}
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden">
                {conversation.user.image ? (
                  <img
                    src={conversation.user.image}
                    alt={conversation.user.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-500 text-white font-semibold text-lg">
                    {conversation.user.name.charAt(0)}
                  </div>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center justify-between mb-1">
                <h3 className={`font-semibold text-gray-900 truncate ${
                  !conversation.lastMessage.read ? 'font-bold' : ''
                }`}>
                  {conversation.user.name}
                </h3>
                <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                  {formatTimestamp(conversation.lastMessage.timestamp)}
                </span>
              </div>
              {conversation.user.headline && (
                <p className="text-xs text-gray-500 truncate mb-1">
                  {conversation.user.headline}
                </p>
              )}
              <div className="flex items-center justify-between">
                <p className={`text-sm truncate ${
                  !conversation.lastMessage.read ? 'font-semibold text-gray-900' : 'text-gray-600'
                }`}>
                  {conversation.lastMessage.text}
                </p>
                {conversation.unreadCount && conversation.unreadCount > 0 && (
                  <span className="ml-2 bg-blue-600 text-white text-xs font-semibold rounded-full h-5 min-w-[20px] px-1.5 flex items-center justify-center">
                    {conversation.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
