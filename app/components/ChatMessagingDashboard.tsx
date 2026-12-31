'use client'

import React, { useState } from 'react'
import { useConversations } from '@/app/hooks/useChat'
import { useSearchMessages } from '@/app/hooks/useMessages'
import {
  Search,
  Settings,
  Phone,
  Video,
  Info,
  MoreVertical
} from 'lucide-react'
import MessageList from '@/app/components/MessageList'
import MessageInput from '@/app/components/MessageInput'
import TypingIndicator from '@/app/components/TypingIndicator'
import ThreadView from '@/app/components/ThreadView'

export default function ChatMessagingDashboard() {
  const { conversations, stats, createConversation } = useConversations()
  const { results: searchResults, search, clearSearch } = useSearchMessages()

  const [selectedConversationId, setSelectedConversationId] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [showThreadView, setShowThreadView] = useState(false)
  const [selectedMessageId, setSelectedMessageId] = useState<string>('')
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [showConversationInfo, setShowConversationInfo] = useState(false)

  const selectedConversation = conversations.find(
    (c) => c.id === selectedConversationId
  )

  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchQuery(query)

    if (query.trim()) {
      await search(query, {
        conversationId: selectedConversationId
      })
      setShowSearchResults(true)
    } else {
      clearSearch()
      setShowSearchResults(false)
    }
  }

  const handleSelectMessage = (messageId: string) => {
    setSelectedMessageId(messageId)
    setShowThreadView(true)
  }

  const handleCreateConversation = () => {
    // This would open a modal to select participants
    console.log('Create new conversation')
  }

  const stats_info = [
    {
      label: 'Total Chats',
      value: stats.totalConversations,
    },
    {
      label: 'Total Messages',
      value: stats.totalMessages,
    },
    {
      label: 'Avg Response Time',
      value: stats.averageResponseTime + 'min'
    },
    {
      label: 'Storage Used',
      value: (stats.storageUsed / 1024 / 1024).toFixed(2) + ' MB'
    }
  ]

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <div className="w-80 border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Messages</h1>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={handleSearch}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2 p-4 border-b border-gray-200">
          {stats_info.map((stat) => (
            <div
              key={stat.label}
              className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-3"
            >
              <p className="text-xs text-gray-600 font-medium">{stat.label}</p>
              <p className="text-lg font-bold text-gray-900 mt-1">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
              <p className="text-gray-500">No conversations yet</p>
              <button
                onClick={handleCreateConversation}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Start a conversation
              </button>
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConversationId(conv.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    selectedConversationId === conv.id
                      ? 'bg-blue-100 border-l-4 border-blue-600'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <img
                      src={conv.avatar || '/default-avatar.png'}
                      alt="conversation"
                      className="w-8 h-8 rounded-full"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {conv.name || `Chat ${conv.participantIds.length} people`}
                      </p>
                      <p className="text-xs text-gray-600 truncate">
                        {conv.lastMessage?.content || 'No messages'}
                      </p>
                    </div>
                  </div>,
                  {conv.unreadCount > 0 && (
                    <div className="inline-block bg-red-600 text-white text-xs px-2 py-0.5 rounded-full">,
                      {conv.unreadCount}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}, {selectedConversation ? (
        <div className="flex-1 flex flex-col">,
          {/* Conversation Header */}
          <div className="h-16 border-b border-gray-200 px-6 flex items-center justify-between bg-white">
            <div className="flex items-center gap-3">,
              {selectedConversation && (
                <>
                  <img
                    src={selectedConversation.avatar || '/default-avatar.png'}
                    alt="conversation"
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">,
                      {selectedConversation.name ||
                        `Chat ${selectedConversation.participantIds.length} people`}
                    </p>
                    <p className="text-xs text-green-600">Active now</p>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Phone className="w-5 h-5 text-gray-600" />
              </button>
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Video className="w-5 h-5 text-gray-600" />
              </button>
              <button
                onClick={() => setShowConversationInfo(!showConversationInfo)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Info className="w-5 h-5 text-gray-600" />
              </button>
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <MoreVertical className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 flex flex-col">
              <MessageList
                conversationId={selectedConversationId}
                onMessageSelect={handleSelectMessage}
              />
              <TypingIndicator
                userName="John Doe"
                userAvatar="/default-avatar.png"
              />
              <MessageInput
                conversationId={selectedConversationId}
                onSendMessage={async (content) => {
                  console.log('Send message:', content)
                }}
              />
            </div>

            {/* Thread View */}
            {showThreadView && selectedMessageId && (
              <ThreadView
                messageId={selectedMessageId}
                conversationId={selectedConversationId}
                onClose={() => {
                  setShowThreadView(false)
                  setSelectedMessageId('')
                }}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-500 text-lg">
              Select a conversation to start messaging
            </p>
          </div>
        </div>
      )}
    </div>
  )
}