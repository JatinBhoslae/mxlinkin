'use client'

import React from 'react'

interface TypingIndicatorProps {
  userName: string
  userAvatar?: string
}

export default function TypingIndicator({
  userName,
  userAvatar
}: TypingIndicatorProps) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600">,
      {userAvatar && (
        <img
          src={userAvatar}
          alt={userName}
          className="w-6 h-6 rounded-full"
        />
      )}
      <span className="font-medium">{userName}</span>
      <span>is typing</span>
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
      </div>
    </div>
  )
}
