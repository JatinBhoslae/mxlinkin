'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useMessageReactions } from '@/app/hooks/useChat'
import { X } from 'lucide-react'

interface ReactionPickerProps {
  messageId: string
  onClose: () => void
  position?: 'top' | 'bottom'
}

export default function ReactionPicker({
  messageId,
  onClose,
  position = 'bottom'
}: ReactionPickerProps) {
  const { reactions, addReaction } = useMessageReactions(messageId)
  const pickerRef = useRef<HTMLDivElement>(null)
  const [customEmoji, setCustomEmoji] = useState('')

  const commonEmojis = [
    '👍',
    '❤️',
    '😂',
    '😮',
    '😢',
    '😠',
    '🔥',
    '👏',
    '🎉',
    '💯'
  ]

  const handleReactionClick = (emoji: string) => {
    addReaction(emoji)
    onClose()
  }

  const handleCustomEmojiChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setCustomEmoji(value)
    if (value) {
      addReaction(value)
      setCustomEmoji('')
    }
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])

  return (
    <div
      ref={pickerRef}
      className={`absolute z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-3 ${
        position === 'top' ? 'bottom-12' : 'top-12'
      } right-0`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-gray-700">Add reaction</span>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Reactions */}
      <div className="grid grid-cols-5 gap-2 mb-3">,
        {commonEmojis.map((emoji) => (
          <button
            key={emoji}
            onClick={() => handleReactionClick(emoji)}
            className="text-2xl hover:scale-125 transition-transform p-1"
          >,
            {emoji}
          </button>
        ))}
      </div>

      {/* Custom Emoji Input */}
      <div className="border-t border-gray-200 pt-3">
        <label className="text-xs text-gray-600 block mb-2">
          Custom emoji
        </label>
        <input
          type="text"
          value={customEmoji}
          onChange={handleCustomEmojiChange}
          placeholder="Type emoji..."
          maxLength={2}
          className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Recent Reactions */}, {reactions.length > 0 && (
        <div className="border-t border-gray-200 mt-3 pt-3">
          <p className="text-xs text-gray-600 mb-2">Reactions to this message</p>
          <div className="flex flex-wrap gap-1">
            {reactions.map((reaction: any) => (
              <span
                key={reaction.emoji}
                className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-xs"
              >
                {reaction.emoji} {reaction.count}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}