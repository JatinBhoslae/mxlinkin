'use client'

import React, { useState, useEffect, useRef } from 'react'
import { MoreVertical, Trash2, Copy } from 'lucide-react'
import Image from 'next/image'
import { Modal } from '@/components/ui/Modal'

export interface MessageItem {
  id: string
  senderId: string
  senderName: string
  senderAvatar?: string
  content: string
  timestamp: string
  isOwn: boolean
  syncStatus?: 'queued' | 'retrying' | 'failed' | 'sent'
  retryAttempts?: number
  edited?: boolean
  reactions?: { emoji: string; count: number }[]
}

interface MessageThreadProps {
  messages: MessageItem[]
  currentUserId: string
  onDelete?: (messageId: string) => void
  onEdit?: (messageId: string, content: string) => void
  loading?: boolean
}

export function MessageThread({
  messages,
  currentUserId,
  onDelete,
  onEdit,
  loading = false
}: MessageThreadProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [pendingDeleteMessageId, setPendingDeleteMessageId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const getTimeString = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    const seconds = Math.floor(diff / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (seconds < 60) return 'just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const groupedMessages = messages.reduce<Record<string, MessageItem[]>>(
    (groups, msg) => {
      const dateKey = new Date(msg.timestamp).toLocaleDateString()
      if (!groups[dateKey]) {
        groups[dateKey] = []
      }
      groups[dateKey].push(msg)
      return groups
    },
    {}
  )

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-500">Loading messages...</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-gray-500">No messages yet. Start the conversation!</p>
        </div>
      ) : (
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {Object.entries(groupedMessages).map(([dateKey, dayMessages]) => (
            <div key={dateKey}>
              <div className="my-4 flex items-center justify-center">
                <span className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-500">
                  {formatDate(dateKey)}
                </span>
              </div>

              <div className="space-y-3">
                {dayMessages.map((msg, idx) => {
                  const showAvatar =
                    idx === 0 || dayMessages[idx - 1].senderId !== msg.senderId

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-3 ${msg.isOwn ? 'flex-row-reverse' : ''}`}
                    >
                      {showAvatar ? (
                        msg.senderAvatar ? (
                          <Image
                            src={msg.senderAvatar}
                            alt={msg.senderName}
                            width={32}
                            height={32}
                            className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                            {msg.senderName.charAt(0)}
                          </div>
                        )
                      ) : (
                        <div className="w-8 h-8 flex-shrink-0" />
                      )}

                      <div className={`relative flex gap-2 ${msg.isOwn ? 'flex-row-reverse' : ''}`}>
                        <div
                          className={`max-w-xs rounded-lg border px-4 py-2 lg:max-w-md ${
                            msg.isOwn
                              ? 'rounded-br-none border-blue-600 bg-blue-600 text-white'
                              : 'rounded-bl-none border-gray-200 bg-gray-100 text-gray-900'
                          }`}
                        >
                          {!msg.isOwn && showAvatar && (
                            <p className="text-xs font-semibold mb-1 text-gray-600">
                              {msg.senderName}
                            </p>
                          )}
                          <p className="text-sm break-words">{msg.content}</p>
                          {msg.edited && (
                            <p className="text-xs opacity-70 mt-1">(edited)</p>
                          )}
                          <p
                            className={`text-xs mt-1 ${
                              msg.isOwn ? 'text-blue-100' : 'text-gray-500'
                            }`}
                          >
                            {getTimeString(msg.timestamp)}
                          </p>
                          {msg.isOwn && msg.syncStatus && msg.syncStatus !== 'sent' && (
                            <p className={`text-xs mt-1 ${msg.syncStatus === 'failed' ? 'text-red-200' : 'text-blue-100'}`}>
                              {msg.syncStatus === 'queued' && 'Queued offline'}
                              {msg.syncStatus === 'retrying' && `Retrying sync${msg.retryAttempts ? ` (${msg.retryAttempts})` : ''}`}
                              {msg.syncStatus === 'failed' && 'Sync failed'}
                            </p>
                          )}
                        </div>

                        {msg.isOwn && (
                          <button
                            onClick={() =>
                              setOpenMenuId(openMenuId === msg.id ? null : msg.id)
                            }
                            className="mt-1 rounded p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-1 focus:ring-gray-300"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        )}
                        {openMenuId === msg.id && msg.isOwn && (
                          <div className="absolute right-0 top-8 z-10 rounded-lg border border-gray-200 bg-white shadow-lg">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(msg.content)
                                setOpenMenuId(null)
                              }}
                              className="flex w-full items-center gap-2 rounded-t-lg px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                            >
                              <Copy className="w-4 h-4" />
                              Copy
                            </button>
                            <button
                              onClick={() => {
                                setPendingDeleteMessageId(msg.id)
                                setOpenMenuId(null)
                              }}
                              className="flex w-full items-center gap-2 rounded-b-lg px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>

                      {msg.reactions && msg.reactions.length > 0 && (
                        <div className="flex gap-1 -mt-2">
                          {msg.reactions.map((reaction, idx) => (
                            <span
                              key={idx}
                              className="text-xs bg-gray-100 px-2 py-1 rounded-full"
                            >
                              {reaction.emoji} {reaction.count}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      )}

      <Modal
        isOpen={pendingDeleteMessageId !== null}
        onClose={() => setPendingDeleteMessageId(null)}
        title="Delete message"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">Are you sure you want to delete this message?</p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setPendingDeleteMessageId(null)}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (pendingDeleteMessageId) {
                onDelete?.(pendingDeleteMessageId)
              }
              setPendingDeleteMessageId(null)
            }}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  )
}
