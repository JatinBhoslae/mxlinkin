'use client'
/* eslint-disable @next/next/no-img-element */

import { useState, useRef, useEffect } from 'react'
import { Send, MoreVertical, Phone, Video, Info, Image as ImageIcon, Smile } from 'lucide-react'
import { MessageBubble } from './MessageBubble'

interface Message {
  id: string
  text: string
  timestamp: string
  senderId: string
  read?: boolean
}

interface ChatWindowProps {
  conversation: {
    id: string
    user: {
      id: string
      name: string
      image?: string
      headline?: string
      isOnline?: boolean
    }
  }
  messages: Message[]
  currentUserId: string
  onSendMessage: (text: string) => void
}

export function ChatWindow({ conversation, messages, currentUserId, onSendMessage }: ChatWindowProps) {
  const [messageText, setMessageText] = useState('')
  const [showMenu, setShowMenu] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = () => {
    if (messageText.trim()) {
      onSendMessage(messageText.trim())
      setMessageText('')
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
      }
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessageText(e.target.value)
    // Auto-resize textarea
    e.target.style.height = 'auto'
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
              {conversation.user.image ? (
                <img
                  src={conversation.user.image}
                  alt={conversation.user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-blue-500 text-white font-semibold">
                  {conversation.user.name.charAt(0)}
                </div>
              )}
            </div>
            {conversation.user.isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{conversation.user.name}</h3>
            {conversation.user.headline && (
              <p className="text-xs text-gray-500">{conversation.user.headline}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-full">
            <Phone className="h-5 w-5" />
          </button>
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-full">
            <Video className="h-5 w-5" />
          </button>
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-full">
            <Info className="h-5 w-5" />
          </button>
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
            {showMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-10">
                <button className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100">
                  View Profile
                </button>
                <button className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100">
                  Mute Conversation
                </button>
                <button className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50">
                  Delete Conversation
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {messages.map((message, index) => {
          const isOwn = message.senderId === currentUserId
          const previousMessage = index > 0 ? messages[index - 1] : null
          const showAvatar = !previousMessage || previousMessage.senderId !== message.senderId

          return (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={isOwn}
              senderName={isOwn ? 'You' : conversation.user.name}
              senderImage={isOwn ? undefined : conversation.user.image}
              showAvatar={showAvatar}
            />
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex items-end gap-2">
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-full mb-1">
            <ImageIcon className="h-5 w-5" />
          </button>
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-full mb-1">
            <Smile className="h-5 w-5" />
          </button>
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={messageText}
              onChange={handleTextareaChange}
              onKeyPress={handleKeyPress}
              placeholder="Write a message..."
              className="w-full resize-none rounded-full border border-gray-300 px-4 py-2 pr-12 focus:outline-none focus:border-blue-500 max-h-[120px]"
              rows={1}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!messageText.trim()}
            className={`p-2 rounded-full mb-1 ${
              messageText.trim()
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
