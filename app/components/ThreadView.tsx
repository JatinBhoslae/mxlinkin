'use client'

import React, { useState, useRef } from 'react'
import { useThreads } from '@/app/hooks/useMessages'
import { MessageCircle, ChevronDown } from 'lucide-react'

interface ThreadViewProps {
  messageId: string,
  conversationId: string,
  onClose: () => void
}

export default function ThreadView({
  messageId,
  conversationId,
  onClose
}: ThreadViewProps) {
  const { threads, expandedThreads, fetchThread, toggleThreadExpanded, replyInThread } =
    useThreads(conversationId)
  const [replyContent, setReplyContent] = useState('')
  const [isSending, setIsSending] = useState(false)
  const threadMessages = threads[messageId] || []

  const handleSendReply = async () => {
    if (!replyContent.trim()) return

    setIsSending(true)
    try {
      await replyInThread(messageId, replyContent)
      setReplyContent('')
    } finally {
      setIsSending(false)
    }
  }
  const isExpanded = expandedThreads.has(messageId)

  return (
    <div className="bg-white border-l border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-blue-600" />
            <span className="font-semibold text-gray-900">,
              {threadMessages.length} replies
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Thread Messages */}
      <div className="max-h-96 overflow-y-auto">,
        {threadMessages.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            No replies yet
          </div>
        ) : (
          <div className="space-y-3 p-4">,
            {threadMessages.map((reply: any) => (
              <div key={reply.id} className="bg-gray-50 rounded p-3">
                <div className="flex items-center gap-2 mb-2">
                  <img
                    src={reply.senderAvatar || '/default-avatar.png'}
                    alt={reply.senderName}
                    className="w-6 h-6 rounded-full"
                  />
                  <span className="font-medium text-sm">{reply.senderName}</span>
                  <span className="text-xs text-gray-500">,
                    {new Date(reply.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                <p className="text-sm text-gray-800">{reply.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reply Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSendReply()
              }
            }}
            placeholder="Reply to thread..."
            className="flex-1 px-3 py-2 border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
          <button
            onClick={handleSendReply}
            disabled={!replyContent.trim() || isSending}
            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded disabled:opacity-50 transition-colors font-medium text-sm"
          >,
            {isSending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}
