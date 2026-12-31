'use client'
/* eslint-disable @next/next/no-img-element */

interface MessageBubbleProps {
  message: {
    id: string
    text: string
    timestamp: string
    senderId: string
    read?: boolean
  }
  isOwn: boolean
  senderName?: string
  senderImage?: string
  showAvatar?: boolean
}

export function MessageBubble({ message, isOwn, senderName, senderImage, showAvatar = true }: MessageBubbleProps) {
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }

  return (
    <div className={`flex items-end gap-2 mb-4 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      {showAvatar && !isOwn && (
        <div className="flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden">
            {senderImage ? (
              <img src={senderImage} alt={senderName || 'User'} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-500 text-white text-sm font-semibold">
                {senderName?.charAt(0) || 'U'}
              </div>
            )}
          </div>
        </div>
      )}
      
      {!showAvatar && !isOwn && <div className="w-8" />}

      {/* Message Bubble */}
      <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[70%]`}>
        <div
          className={`rounded-2xl px-4 py-2 ${
            isOwn
              ? 'bg-blue-600 text-white rounded-br-sm'
              : 'bg-gray-200 text-gray-900 rounded-bl-sm'
          }`}
        >
          <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
        </div>
        <span className="text-xs text-gray-500 mt-1 px-2">
          {formatTimestamp(message.timestamp)}
        </span>
      </div>
    </div>
  )
}
