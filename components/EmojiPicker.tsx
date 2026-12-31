'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

const EMOJIS = [
  '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
  '😊', '😇', '🙂', '🙃', '😉', '😍', '🥰', '😘',
  '😋', '😎', '🤔', '🤗', '🤩', '😢', '😭', '😡',
  '👍', '👎', '👏', '🙌', '🤝', '🙏', '💪', '🫶',
  '❤️', '💛', '💚', '💙', '💜', '🔥', '🎉', '✨',
  '💯', '✅', '⭐', '🌟', '🚀', '💡', '🎯', '🌈',
]

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
  children: ReactNode
  className?: string
}

export function EmojiPicker({ onSelect, children, className = '' }: EmojiPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={pickerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Add emoji"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={className}
      >
        {children}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Choose an emoji"
      className="absolute left-0 top-full z-30 mt-2 grid max-h-64 w-64 grid-cols-8 gap-1 overflow-y-auto overscroll-contain rounded-lg border border-[#dedede] bg-white p-2 shadow-lg"

           >
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onSelect(emoji)
                setIsOpen(false)
              }}
              aria-label={`Insert ${emoji}`}
              className="rounded p-1 text-xl transition hover:bg-[#f3f2ef] focus:bg-[#f3f2ef] focus:outline-none"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
