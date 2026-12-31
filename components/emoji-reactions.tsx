'use client'

import { useState, useEffect, useRef } from 'react'

export type EmojiType = '❤️' | '👏' | '🔥' | '💯' | '😂' | '😮' | '👍' | '🎉'

interface FloatingEmoji {
  id: string
  emoji: EmojiType
  x: number
  y: number
}

interface EmojiReactionsProps {
  onReaction?: (emoji: EmojiType) => void
  reactions?: Array<{ emoji: EmojiType; userId: string }>
}

const EMOJIS: EmojiType[] = ['❤️', '👏', '🔥', '💯', '😂', '😮', '👍', '🎉']

export default function EmojiReactions({ onReaction, reactions = [] }: EmojiReactionsProps) {
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([])
  const [showPicker, setShowPicker] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Add emoji animation
  const addFloatingEmoji = (emoji: EmojiType) => {
    const container = containerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()
    const id = `${Date.now()}-${Math.random()}`
    
    const newEmoji: FloatingEmoji = {
      id,
      emoji,
      x: Math.random() * (rect.width - 60), // Random horizontal position
      y: rect.height, // Start from bottom
    }

    setFloatingEmojis(prev => [...prev, newEmoji])

    // Remove after animation completes
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id))
    }, 3000)
  }

  // Handle incoming reactions from other users
  useEffect(() => {
    if (reactions.length > 0) {
      const latestReaction = reactions[reactions.length - 1]
      addFloatingEmoji(latestReaction.emoji)
    }
  }, [reactions.length])

  const handleEmojiClick = (emoji: EmojiType) => {
    // Add local animation
    addFloatingEmoji(emoji)
    
    // Notify parent component
    onReaction?.(emoji)
    
    // Close picker
    setShowPicker(false)
  }

  return (
    <div className="relative" ref={containerRef}>
      {/* Floating emojis animation container */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
        {floatingEmojis.map(({ id, emoji, x, y }) => (
          <div
            key={id}
            className="absolute text-4xl animate-float-up opacity-0"
            style={{
              left: `${x}px`,
              bottom: `${y}px`,
              animation: 'floatUp 3s ease-out forwards',
            }}
          >
            {emoji}
          </div>
        ))}
      </div>

      {/* Emoji picker button */}
      <div className="relative">
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="bg-gray-700 hover:bg-gray-600 text-white p-3 rounded-full transition shadow-lg"
          title="React with emoji"
        >
          <span className="text-xl">😊</span>
        </button>

        {/* Emoji picker dropdown */}
        {showPicker && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowPicker(false)}
            />

            {/* Picker panel */}
            <div className="absolute bottom-full left-0 mb-2 bg-gray-800 border border-gray-700 rounded-lg p-2 shadow-xl z-50 animate-scale-in">
              <div className="grid grid-cols-4 gap-2">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => handleEmojiClick(emoji)}
                    className="text-3xl p-2 hover:bg-gray-700 rounded-lg transition transform hover:scale-125 active:scale-110"
                    title={`React with ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Global CSS for animations */}
      <style jsx global>{`
        @keyframes floatUp {
          0% {
            opacity: 0;
            transform: translateY(0) scale(0.5);
          }
          20% {
            opacity: 1;
            transform: translateY(-50px) scale(1);
          }
          80% {
            opacity: 1;
            transform: translateY(-300px) scale(1.2);
          }
          100% {
            opacity: 0;
            transform: translateY(-400px) scale(1.5) rotate(45deg);
          }
        }

        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.8);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .animate-float-up {
          animation: floatUp 3s ease-out forwards;
        }

        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>
  )
}
