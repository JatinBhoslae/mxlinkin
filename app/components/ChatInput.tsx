'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Send, Paperclip, Smile } from 'lucide-react'

interface ChatInputProps {
  onSendMessage: (content: string) => Promise<void>
  onTyping?: () => void
  disabled?: boolean
  placeholder?: string
  allowAttachments?: boolean
  allowEmojis?: boolean
}

export function ChatInput({
  onSendMessage,
  onTyping,
  disabled = false,
  placeholder = 'Message...',
  allowAttachments = true,
  allowEmojis = true
}: ChatInputProps) {
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const emojis = ['😊', '😂', '👍', '❤️', '🎉', '😍', '🔥', '💯']

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setContent(value)

    // Auto-grow textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`
    }

    // Trigger typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    onTyping?.()
    typingTimeoutRef.current = setTimeout(() => {}, 1000)
  }

  const handleSend = async () => {
    if (!content.trim() || sending || disabled) return

    setSending(true)
    try {
      await onSendMessage(content.trim())
      setContent('')
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
      }
    } catch (error) {
      console.error('Failed to send message:', error)
    } finally {
      setSending(false)
    }
  }
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const addEmoji = (emoji: string) => {
    setContent(content + emoji)
    setShowEmojiPicker(false)
    textareaRef.current?.focus()
  }

  return (
    <div className="bg-white border-t border-gray-200 p-4">
      {showEmojiPicker && (
        <div className="mb-3 p-3 bg-gray-50 rounded-lg flex flex-wrap gap-2">
          {emojis.map((emoji, idx) => (
            <button
              key={idx}
              onClick={() => addEmoji(emoji)}
              className="p-2 hover:bg-gray-200 rounded transition-colors text-xl"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2 items-end">
        {allowAttachments && (
          <button
            type="button"
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="Attach file"
            disabled={disabled || sending}
          >
            <Paperclip className="w-5 h-5" />
          </button>
        )}

        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled || sending}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500 resize-none max-h-[150px] min-h-[44px]"
            rows={1}
          />
        </div>

        {allowEmojis && (
          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title="Add emoji"
            disabled={disabled || sending}
          >
            <Smile className="w-5 h-5" />
          </button>
        )}

        <button
          onClick={handleSend}
          disabled={!content.trim() || sending || disabled}
          className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          title="Send message"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>

      <p className="text-xs text-gray-500 mt-2">Shift + Enter for new line</p>
    </div>
  )
}