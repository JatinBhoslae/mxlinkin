'use client'

import React, { useEffect, useRef } from 'react'
import { formatMessageTime } from '@/lib/chat-messaging-utils'
import { useRealTimeMessages } from '@/app/hooks/useChat'
import { useReadReceipts } from '@/app/hooks/useMessages'
import { Heart, MessageCircle, Share2, Download, Copy, Trash2 } from 'lucide-react'

interface MessageListProps {
  conversationId: string
  onMessageSelect?: (messageId: string) => void
  showReactions?: boolean
}

export default function MessageList({
  conversationId,
  onMessageSelect,
  showReactions = true
}: MessageListProps) {
  const { messages, loading, error } = useRealTimeMessages(conversationId)
  const { readReceipts } = useReadReceipts(conversationId)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading messages...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-red-600">
          <p className="font-medium">Error loading messages</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
      {messages.length === 0 ? (
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-500">No messages yet. Start the conversation!</p>
        </div>
      ) : (
        messages.map((message) => {
          const isRead = readReceipts[message.id]?.length > 0
          const showReadReceipt = isRead && message.senderId !== 'current-user'

          return (
            <div
              key={message.id}
              className="group hover:bg-gray-50 rounded-lg p-3 transition-colors"
              onClick={() => onMessageSelect?.(message.id)}
            >
              <div className="flex gap-3">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-semibold">
                    {message.senderId.charAt(0).toUpperCase()}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900">
                      User {message.senderId.slice(0, 8)}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatMessageTime(message.createdAt)}
                    </span>
                    {showReadReceipt && (
                      <span className="text-xs text-blue-600">Read</span>
                    )}
                  </div>

                  <p className="text-gray-800 mt-1 break-words whitespace-pre-wrap">
                    {message.content}
                  </p>

                  {message.attachments && message.attachments.length > 0 && (
                    <div className="mt-2 grid grid-cols-2 gap-2 max-w-xs">
                      {message.attachments.map((attachment) => (
                        <a
                          key={attachment.id}
                          href={attachment.url}
                          download
                          className="flex items-center gap-2 p-2 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          <span className="text-xs truncate">{attachment.fileName}</span>
                        </a>
                      ))}
                    </div>
                  )}

                  {showReactions && message.reactions && message.reactions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {message.reactions
                        .reduce((acc: any[], reaction) => {
                          const existing = acc.find((r) => r.emoji === reaction.emoji)
                          if (existing) {
                            existing.count += 1
                          } else {
                            acc.push({ emoji: reaction.emoji, count: 1 })
                          }
                          return acc
                        }, [])
                        .map(({ emoji, count }) => (
                          <button
                            key={emoji}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-xs transition-colors"
                          >
                            <span>{emoji}</span>
                            {count > 1 && <span className="text-gray-600">{count}</span>}
                          </button>
                        ))}
                    </div>
                  )}

                  {message.editedAt && (
                    <p className="text-xs text-gray-500 mt-1">
                      (edited {formatMessageTime(message.editedAt)})
                    </p>
                  )}
                </div>

                <div className="hidden group-hover:flex items-center gap-1 flex-shrink-0">
                  {showReactions && (
                    <button
                      title="React"
                      className="p-2 hover:bg-gray-200 rounded transition-colors"
                    >
                      <Heart className="w-4 h-4 text-gray-600" />
                    </button>
                  )}
                  <button
                    title="Reply"
                    className="p-2 hover:bg-gray-200 rounded transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-gray-600" />
                  </button>
                  <button
                    title="Copy"
                    onClick={() => navigator.clipboard.writeText(message.content)}
                    className="p-2 hover:bg-gray-200 rounded transition-colors"
                  >
                    <Copy className="w-4 h-4 text-gray-600" />
                  </button>
                  <button
                    title="Share"
                    className="p-2 hover:bg-gray-200 rounded transition-colors"
                  >
                    <Share2 className="w-4 h-4 text-gray-600" />
                  </button>
                  {message.senderId === 'current-user' && (
                    <button
                      title="Delete"
                      className="p-2 hover:bg-red-100 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })
      )}
      <div ref={messagesEndRef} />
    </div>
  )
}
