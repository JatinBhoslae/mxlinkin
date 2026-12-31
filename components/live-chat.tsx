'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useSocket } from '@/hooks/use-socket'
import { MessageCircle, Send, Check, CheckCheck, Sparkles } from 'lucide-react'
import {
  enqueueOfflineAction,
  getOfflineActionByClientId,
  subscribeOfflineQueue,
} from '@/lib/offlineActionQueue'

interface Message {
  id: string
  content: string
  senderId: string
  senderName?: string
  timestamp: Date
  isRead: boolean
  syncStatus?: 'queued' | 'retrying' | 'failed' | 'sent'
  retryAttempts?: number
}

interface PendingQueuedMessage {
  clientActionId: string
  tempMessageId: string
}

interface ChatProps {
  recipientId: string
  recipientName: string
  conversationId?: string
}

export function LiveChat({ recipientId, recipientName, conversationId }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [isAiLoading, setIsAiLoading] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([])
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null)
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set())
  const [pendingQueuedMessages, setPendingQueuedMessages] = useState<PendingQueuedMessage[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const {
    sendMessage,
    markRead,
    sendTyping,
    sendStopTyping,
    getOnlineUsers,
    isConnected,
  } = useSocket({
    onMessageReceived: (message) => {
      setMessages((prev) => [...prev, message])
      // Mark as read
      if (message.senderId === recipientId) {
        markRead([message.id])
      }
    },
    onTyping: (data) => {
      if (data.userId === recipientId) {
        setIsTyping(true)
      }
    },
    onStopTyping: (data) => {
      if (data.userId === recipientId) {
        setIsTyping(false)
      }
    },
    onUserOnline: (userId) => {
      if (userId === recipientId) {
        setOnlineUsers((prev) => new Set([...prev, userId]))
      }
    },
    onUserOffline: (userId) => {
      if (userId === recipientId) {
        setOnlineUsers((prev) => {
          const next = new Set(prev)
          next.delete(userId)
          return next
        })
      }
    },
  })

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // Get online users on mount
  useEffect(() => {
    if (isConnected) {
      getOnlineUsers()
    }
  }, [isConnected, getOnlineUsers])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value)

    // Send typing indicator
    sendTyping(recipientId)

    // Clear previous timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout)
    }

    // Set new timeout to stop typing
    const timeout = setTimeout(() => {
      sendStopTyping(recipientId)
    }, 1000)

    setTypingTimeout(timeout)
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()

    if (!input.trim()) return

    const trimmedInput = input.trim()

    const enqueueMessage = () => {
      if (!conversationId) {
        return false
      }

      const clientActionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      const tempMessageId = `queued-${clientActionId}`

      enqueueOfflineAction({
        type: 'send_message',
        endpoint: `/api/messaging/conversations/${conversationId}/messages`,
        method: 'POST',
        payload: {
          content: trimmedInput,
          type: 'text',
          clientActionId,
        },
      })

      setMessages((prev) => [
        ...prev,
        {
          id: tempMessageId,
          content: trimmedInput,
          senderId: 'self',
          senderName: 'You',
          timestamp: new Date(),
          isRead: false,
          syncStatus: 'queued',
          retryAttempts: 0,
        },
      ])

      setPendingQueuedMessages((prev) => [...prev, { clientActionId, tempMessageId }])
      return true
    }

    if (!isConnected) {
      const wasQueued = enqueueMessage()
      if (!wasQueued) {
        return
      }

      setInput('')
      setAiSuggestions([])
      sendStopTyping(recipientId)
      if (typingTimeout) {
        clearTimeout(typingTimeout)
      }
      return
    }

    sendMessage(recipientId, trimmedInput, conversationId)
    setInput('')
    sendStopTyping(recipientId)

    if (typingTimeout) {
      clearTimeout(typingTimeout)
    }

    setAiSuggestions([])
  }

  useEffect(() => {
    if (pendingQueuedMessages.length === 0) {
      return
    }

    const unsubscribe = subscribeOfflineQueue(() => {
      setPendingQueuedMessages((prev) => {
        if (prev.length === 0) {
          return prev
        }

        return prev.filter((pending) => {
          const action = getOfflineActionByClientId(pending.clientActionId)

          if (!action) {
            setMessages((current) =>
              current.map((message) =>
                message.id === pending.tempMessageId
                  ? {
                      ...message,
                      syncStatus: 'sent',
                      retryAttempts: 0,
                    }
                  : message
              )
            )
            return false
          }

          setMessages((current) =>
            current.map((message) =>
              message.id === pending.tempMessageId
                ? {
                    ...message,
                    syncStatus: action.state,
                    retryAttempts: action.attempts,
                  }
                : message
            )
          )

          return true
        })
      })
    })

    return unsubscribe
  }, [pendingQueuedMessages.length])

  const loadAiSuggestions = async () => {
    if (!input.trim()) return

    setIsAiLoading(true)
    try {
      const response = await fetch('/api/messaging/ai/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageContent: input }),
      })

      if (!response.ok) {
        setAiSuggestions([])
        return
      }

      const data = await response.json()
      setAiSuggestions(data.suggestions || [])
    } catch (error) {
      console.error('Failed to load AI suggestions:', error)
      setAiSuggestions([])
    } finally {
      setIsAiLoading(false)
    }
  }

  const isUserOnline = onlineUsers.has(recipientId)

  return (
    <div className="flex flex-col h-[600px] bg-white rounded-lg border border-gray-200 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">{recipientName}</h2>
            <p className="text-xs text-gray-500">
              {isUserOnline ? (
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  Active now
                </span>
              ) : (
                'Offline'
              )}
            </p>
          </div>
        </div>
        {!isConnected && (
          <span className="text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded">
            Connecting...
          </span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <MessageCircle className="w-12 h-12 mb-2 opacity-50" />
            <p>No messages yet. Start a conversation!</p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={msg.id}
              className={`flex ${msg.senderId === recipientId ? 'justify-start' : 'justify-end'}`}
            >
              <div
                className={`max-w-xs px-4 py-2 rounded-lg ${
                  msg.senderId === recipientId
                    ? 'bg-gray-100 text-gray-900'
                    : 'bg-blue-600 text-white'
                }`}
              >
                <p className="text-sm">{msg.content}</p>
                <div
                  className={`flex items-center justify-end gap-1 mt-1 text-xs ${
                    msg.senderId === recipientId ? 'text-gray-500' : 'text-blue-100'
                  }`}
                >
                  <span>
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {msg.senderId !== recipientId && (
                    msg.isRead ? <CheckCheck className="w-3 h-3" /> : <Check className="w-3 h-3" />
                  )}
                </div>
                {msg.senderId !== recipientId && msg.syncStatus && msg.syncStatus !== 'sent' && (
                  <p className={`mt-1 text-xs ${msg.syncStatus === 'failed' ? 'text-red-200' : 'text-blue-100'}`}>
                    {msg.syncStatus === 'queued' && 'Queued offline'}
                    {msg.syncStatus === 'retrying' && `Retrying sync (${msg.retryAttempts || 0})`}
                    {msg.syncStatus === 'failed' && 'Sync failed'}
                  </p>
                )}
              </div>
            </div>
          ))
        )}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-center gap-2">
            <div className="bg-gray-100 rounded-lg px-4 py-2">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="border-t border-gray-200 p-4">
        <div className="mb-2 flex items-center gap-2">
          <button
            type="button"
            onClick={loadAiSuggestions}
            disabled={isAiLoading || !input.trim()}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isAiLoading ? 'Thinking...' : 'AI suggestions'}
          </button>
        </div>

        {aiSuggestions.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {aiSuggestions.map((suggestion, index) => (
              <button
                key={`${suggestion}-${index}`}
                type="button"
                onClick={() => setInput(suggestion)}
                className="text-xs px-2.5 py-1 rounded-full border border-gray-200 text-gray-700 hover:bg-gray-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            placeholder="Type a message..."
            disabled={!isConnected}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 disabled:bg-gray-50"
          />
          <button
            type="submit"
            disabled={!isConnected || !input.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 transition-colors flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  )
}
