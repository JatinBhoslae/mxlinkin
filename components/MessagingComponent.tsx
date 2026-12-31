'use client'

import { useEffect, useState } from 'react'
import { useMessaging } from '@/hooks/useSocket'
import {
  enqueueOfflineAction,
  getOfflineActionByClientId,
  subscribeOfflineQueue,
} from '@/lib/offlineActionQueue'

interface Message {
  id: string
  content: string
  senderId: string
  senderName: string
  timestamp: Date
  read: boolean
  syncStatus?: 'queued' | 'retrying' | 'failed' | 'sent'
  retryAttempts?: number
}

interface PendingQueuedMessage {
  clientActionId: string
  tempMessageId: string
}

interface MessagingComponentProps {
  conversationId: string
  userId: string
  userName: string
}

export function MessagingComponent({
  conversationId,
  userId,
  userName,
}: MessagingComponentProps) {
  const { sendMessage, subscribeToMessages, markMessageAsRead, sendTypingIndicator, stopTypingIndicator } =
    useMessaging()
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set())
  const [pendingQueuedMessages, setPendingQueuedMessages] = useState<PendingQueuedMessage[]>([])
  const typingTimeoutRef: any = {}

  // Subscribe to messages
  useEffect(() => {
    const unsubscribe = subscribeToMessages(conversationId, (message: Message) => {
      setMessages((prev) => [...prev, message])
      
      // Auto-mark as read if from another user
      if (message.senderId !== userId) {
        markMessageAsRead(message.id, userId)
      }
    })

    return unsubscribe
  }, [conversationId, userId, subscribeToMessages, markMessageAsRead])

  // Handle typing indicator
  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true)
      sendTypingIndicator(conversationId, userId, userName)
    }

    // Clear existing timeout
    if (typingTimeoutRef[conversationId]) {
      clearTimeout(typingTimeoutRef[conversationId])
    }

    // Set new timeout
    typingTimeoutRef[conversationId] = setTimeout(() => {
      setIsTyping(false)
      stopTypingIndicator(conversationId, userId)
    }, 3000)
  }

  // Handle sending message
  const handleSendMessage = () => {
    if (newMessage.trim()) {
      const trimmedMessage = newMessage.trim()

      const queueMessage = () => {
        const clientActionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
        const tempMessageId = `queued-${clientActionId}`

        enqueueOfflineAction({
          type: 'send_message',
          endpoint: `/api/messaging/conversations/${conversationId}/messages`,
          method: 'POST',
          payload: {
            content: trimmedMessage,
            type: 'text',
            clientActionId,
          },
        })

        setMessages((prev) => [
          ...prev,
          {
            id: tempMessageId,
            content: trimmedMessage,
            senderId: userId,
            senderName: userName,
            timestamp: new Date(),
            read: false,
            syncStatus: 'queued',
            retryAttempts: 0,
          },
        ])

        setPendingQueuedMessages((prev) => [...prev, { clientActionId, tempMessageId }])
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        queueMessage()
      } else {
        sendMessage(conversationId, trimmedMessage, userId)
      }

      setNewMessage('')
      setIsTyping(false)
    }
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

  return (
    <div className="flex flex-col h-full">
      {/* Messages list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.senderId === userId ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-xs px-4 py-2 rounded-lg ${
                msg.senderId === userId ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-900'
              }`}
            >
              {msg.senderName && <p className="text-xs font-semibold opacity-75">{msg.senderName}</p>}
              <p>{msg.content}</p>
              {msg.read && (
                <p className="text-xs opacity-50 mt-1">✓ Read</p>
              )}
              {msg.senderId === userId && msg.syncStatus && msg.syncStatus !== 'sent' && (
                <p className={`text-xs mt-1 ${msg.syncStatus === 'failed' ? 'text-red-200' : 'opacity-75'}`}>
                  {msg.syncStatus === 'queued' && 'Queued offline'}
                  {msg.syncStatus === 'retrying' && `Retrying sync (${msg.retryAttempts || 0})`}
                  {msg.syncStatus === 'failed' && 'Sync failed'}
                </p>
              )}
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {typingUsers.size > 0 && (
          <div className="flex items-center space-x-1 text-gray-500">
            <span className="text-sm">
              {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing
            </span>
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
            </div>
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="border-t p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value)
              handleTyping()
            }}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleSendMessage()
              }
            }}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSendMessage}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}
