'use client'

import React, { useState } from 'react'
import { Search, MoreVertical, Pin, Archive, Trash2 } from 'lucide-react'
import Image from 'next/image'

export interface ConversationItem {
  id: string
  participantId: string
  participantName: string
  participantAvatar?: string
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
  isPinned?: boolean
  isArchived?: boolean
  isOnline?: boolean
}

interface ConversationListProps {
  conversations: ConversationItem[]
  selectedId?: string
  onSelect?: (id: string) => void
  onPin?: (id: string) => void
  onArchive?: (id: string) => void
  onDelete?: (id: string) => void
  loading?: boolean
}

export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  onPin,
  onArchive,
  onDelete,
  loading = false
}: ConversationListProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  const filteredConversations = conversations.filter((conv) =>
    conv.participantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.lastMessage.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const pinnedConversations = filteredConversations.filter((conv) => conv.isPinned)
  const otherConversations = filteredConversations.filter((conv) => !conv.isPinned)

  const getTimeString = (timeString: string) => {
    const date = new Date(timeString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    const seconds = Math.floor(diff / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (seconds < 60) return 'now'
    if (minutes < 60) return `${minutes}m`
    if (hours < 24) return `${hours}h`
    if (days < 7) return `${days}d`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const ConversationRow = ({ conv }: { conv: ConversationItem }) => (
    <div
      onClick={() => onSelect?.(conv.id)}
      className={`relative cursor-pointer border-b border-l border-gray-200 p-4 transition-colors hover:bg-gray-50 ${
        selectedId === conv.id ? 'border-l-blue-500 bg-blue-50 shadow-sm' : 'border-l-transparent'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="relative flex-shrink-0">
          {conv.participantAvatar ? (
            <Image
              src={conv.participantAvatar}
              alt={conv.participantName}
              width={48}
              height={48}
              className="w-12 h-12 rounded-full object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
              {conv.participantName.charAt(0)}
            </div>
          )}
          {conv.isOnline && (
            <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between">
            <h3 className="font-semibold text-gray-900 truncate">{conv.participantName}</h3>
            <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
              {getTimeString(conv.lastMessageTime)}
            </span>
          </div>
          <p className="text-sm text-gray-600 truncate mt-1">{conv.lastMessage}</p>
        </div>

        {conv.unreadCount > 0 && (
          <div className="flex-shrink-0 flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold">
              {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
            </span>
          </div>
        )}

        <button
          onClick={(event) => {
            event.stopPropagation()
            setOpenMenuId(openMenuId === conv.id ? null : conv.id)
          }}
          className="rounded p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-1 focus:ring-gray-300"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {openMenuId === conv.id && (
          <div className="absolute right-4 top-12 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
            <button
              onClick={(event) => {
                event.stopPropagation()
                onPin?.(conv.id)
                setOpenMenuId(null)
              }}
              className="flex w-full items-center gap-3 rounded-t-lg px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Pin className="w-4 h-4" />
              {conv.isPinned ? 'Unpin' : 'Pin conversation'}
            </button>
            <button
              onClick={(event) => {
                event.stopPropagation()
                onArchive?.(conv.id)
                setOpenMenuId(null)
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Archive className="w-4 h-4" />
              {conv.isArchived ? 'Restore' : 'Archive'}
            </button>
            <button
              onClick={(event) => {
                event.stopPropagation()
                onDelete?.(conv.id)
                setOpenMenuId(null)
              }}
              className="flex w-full items-center gap-3 rounded-b-lg px-4 py-3 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-gray-500">Loading conversations...</div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p>No conversations yet</p>
          </div>
        ) : (
          <>
            {pinnedConversations.length > 0 && (
              <>
                <div className="px-4 pt-3 pb-2">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase">Pinned</h3>
                </div>
                {pinnedConversations.map((conv) => (
                  <ConversationRow key={conv.id} conv={conv} />
                ))}
              </>
            )}
            {otherConversations.length > 0 && (
              <>
                {pinnedConversations.length > 0 && (
                  <div className="px-4 pt-2 pb-2">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase">Messages</h3>
                  </div>
                )}
                {otherConversations.map((conv) => (
                  <ConversationRow key={conv.id} conv={conv} />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}