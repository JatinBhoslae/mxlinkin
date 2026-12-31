'use client'

import React, { useCallback, useRef, useState } from 'react'
import { Send, Paperclip, Smile, Loader } from 'lucide-react'
import { useMessageComposer } from '@/app/hooks/useMessages'

interface MessageInputProps {
  conversationId: string,
  onSendMessage: (content: string, type: string) => Promise<void>
  isConnected?: boolean
  placeholder?: string
}

export default function MessageInput({
  conversationId,
  onSendMessage,
  isConnected = true,
  placeholder = 'Type a message...'
}: MessageInputProps) {
  const {
    content,
    attachments,
    mentions,
    hashtags,
    characterCount,
    updateContent,
    addAttachment,
    removeAttachment,
    clearComposer,
    getComposedMessage
  } = useMessageComposer()

  const [isSending, setIsSending] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSendMessage = useCallback(async () => {
    if (!content.trim() || isSending) return

    try {
      setIsSending(true)
      await onSendMessage(content, 'text')
      clearComposer()
      if (textareaRef.current) {
        textareaRef.current.focus()
      }
    } catch (err) {
      console.error('Failed to send message:', err)
    } finally {
      setIsSending(false)
    }
  }, [content, isSending, onSendMessage, clearComposer])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    files.forEach((file) => {
      if (attachments.length < 10) {
        addAttachment(file)
      }
    })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const commonEmojis = ['👍', '❤️', '😂', '😮', '😢', '😠']

  return (
    <div className="border-t border-gray-200 bg-white p-4">
      {/* Attachments Preview */}
      {attachments.length > 0 && (
        <div className="mb-4 grid max-w-md grid-cols-4 gap-2">
          {attachments.map((file, index) => (
            <div
              key={index}
              className="relative group aspect-square rounded border border-gray-200 bg-gray-50 p-2 flex items-center justify-center"
            >
              <div className="text-center truncate max-w-full">
                <p className="text-xs font-medium truncate">{file.name}</p>
                <p className="text-xs text-gray-500">
                  {(file.size / 1024).toFixed(0)}KB
                </p>
              </div>
              <button
                onClick={() => removeAttachment(index)}
                className="absolute -right-2 -top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white group-hover:flex"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
      {/* Mentions & Hashtags Display */}
      {(mentions.length > 0 || hashtags.length > 0) && (
        <div className="mb-3 flex flex-wrap gap-2">
          {mentions.map((mention) => (
            <span
              key={mention}
              className="rounded bg-blue-100 px-2 py-1 text-xs text-blue-700"
            >
              @{mention}
            </span>
          ))}
          {hashtags.map((hashtag) => (
            <span
              key={hashtag}
              className="rounded bg-sky-100 px-2 py-1 text-xs text-sky-700"
            >
              #{hashtag}
            </span>
          ))}
        </div>
      )}
      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className="mb-3 flex gap-2 rounded-lg bg-gray-50 p-3">
          {commonEmojis.map((emoji) => (
            <button
              key={emoji}
              onClick={() => {
                updateContent(content + emoji)
                setShowEmojiPicker(false)
              }}
              className="text-2xl hover:scale-125 transition-transform"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
      {/* Input Area */}
      <div className="flex gap-3">
        {/* File Upload */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={!isConnected}
          className="rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-gray-300"
          title="Attach files"
        >
          <Paperclip className="w-5 h-5 text-gray-600" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          accept="*/*"
        />

        {/* Text Input */}
        <div className="flex-1">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => updateContent(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!isConnected}
            placeholder={isConnected ? placeholder : 'Reconnecting...'}
            rows={3}
            className="w-full resize-none rounded-lg border border-gray-200 p-3 focus:outline-none focus:ring-1 focus:ring-gray-400 disabled:border-gray-200 disabled:bg-gray-50"
          />
          <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
            <span>{characterCount} characters</span>
            {!isConnected && <span className="text-orange-600">Reconnecting...</span>}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            disabled={!isConnected}
            className="rounded-lg p-2 transition-colors hover:bg-gray-100 disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-gray-300"
            title="Add emoji"
          >
            <Smile className="w-5 h-5 text-gray-600" />
          </button>

          {/* Send Button */}
          <button
            onClick={handleSendMessage}
            disabled={!content.trim() || isSending || !isConnected}
            className="flex items-center justify-center rounded-lg bg-blue-600 p-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            title="Send message"
          >
            {isSending ? (
              <Loader className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}