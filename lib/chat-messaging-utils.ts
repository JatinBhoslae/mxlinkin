/**
 * Real-time Chat & Messaging Utilities
 * Enhanced messaging with typing indicators, read receipts, reactions, and search
 */

export type MessageType = 'text' | 'file' | 'image' | 'video' | 'poll' | 'rich_text'
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed'
export type ReactionType = '👍' | '❤️' | '😂' | '😢' | '😮' | '🎉' | '🔥' | 'custom'

export interface Message {
  id: string
  conversationId: string
  senderId: string
  content: string
  type: MessageType
  status: MessageStatus
  createdAt: string
  updatedAt: string
  editedAt?: string
  reactions: MessageReaction[]
  attachments: Attachment[]
  threadReplies?: number
  mentionedUserIds?: string[]
  tags?: string[]
}

export interface MessageReaction {
  userId: string
  emoji: ReactionType
  createdAt: string
}

export interface Attachment {
  id: string
  fileName: string
  fileSize: number
  mimeType: string
  url: string
  duration?: number // for video/audio
  dimensions?: { width: number; height: number } // for images
  createdAt: string
}

export interface Conversation {
  id: string
  participantIds: string[]
  lastMessage?: Message
  lastMessageAt?: string
  unreadCount: number
  isPinned: boolean
  isMuted: boolean
  createdAt: string
  updatedAt: string
  name?: string
  avatar?: string
  isGroup: boolean
}

export interface TypingIndicator {
  userId: string
  conversationId: string
  startedAt: string
}

export interface ReadReceipt {
  userId: string
  messageId: string
  conversationId: string
  readAt: string
}

export interface MessageThread {
  id: string
  parentMessageId: string
  conversationId: string
  replies: Message[]
  replyCount: number
  createdAt: string
}

export interface MessageSearch {
  query: string
  conversationId?: string
  fromUserId?: string
  dateFrom?: string
  dateTo?: string
  hasAttachments?: boolean
}

export interface SearchResult {
  messages: Message[]
  conversationId: string
  highlightedContent: string
}

export interface ChatSettings {
  userId: string
  allowNotifications: boolean
  soundEnabled: boolean
  readReceiptsEnabled: boolean
  typingIndicatorsEnabled: boolean
  autoDeleteMessages: boolean
  autoDeleteAfterDays?: number
}

export interface MessageStats {
  totalMessages: number
  totalConversations: number
  averageResponseTime: number
  mostActiveConversation: string
  totalAttachments: number
  storageUsed: number
}

/**
 * Get message status color
 */
export function getMessageStatusColor(status: MessageStatus): string {
  const colors: Record<MessageStatus, string> = {
    sending: 'gray',
    sent: 'blue',
    delivered: 'blue',
    read: 'green',
    failed: 'red',
  }
  return colors[status] || 'gray'
}

/**
 * Get message status icon
 */
export function getMessageStatusIcon(status: MessageStatus): string {
  const icons: Record<MessageStatus, string> = {
    sending: '⏳',
    sent: '✓',
    delivered: '✓✓',
    read: '✓✓',
    failed: '✗',
  }
  return icons[status] || '•'
}

/**
 * Format message time
 */
export function formatMessageTime(timestamp: string): string {
  const now = new Date()
  const messageTime = new Date(timestamp)
  const diffInMinutes = Math.floor((now.getTime() - messageTime.getTime()) / (1000 * 60))

  if (diffInMinutes === 0) return 'Just now'
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`
  
  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return `${diffInHours}h ago`
  
  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays === 1) return 'Yesterday'
  if (diffInDays < 7) return `${diffInDays}d ago`
  
  return messageTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * Validate message content
 */
export function validateMessageContent(content: string, maxLength: number = 5000): boolean {
  return content.trim().length > 0 && content.length <= maxLength
}

/**
 * Extract mentions from message
 */
export function extractMentions(content: string): string[] {
  const mentionRegex = /@([a-zA-Z0-9_]+)/g
  const matches = content.match(mentionRegex) || []
  return matches.map((m) => m.slice(1)) // Remove @
}

/**
 * Extract hashtags from message
 */
export function extractHashtags(content: string): string[] {
  const hashtagRegex = /#([a-zA-Z0-9_]+)/g
  const matches = content.match(hashtagRegex) || []
  return matches.map((m) => m.slice(1)) // Remove #
}

/**
 * Format message with links and formatting
 */
export function formatMessageContent(content: string): string {
  // URLs
  const urlRegex = /(https?:\/\/[^\s]+)/g
  let formatted = content.replace(urlRegex, '<a href="$1" class="text-blue-500 underline">$1</a>')

  // Mentions
  const mentionRegex = /@([a-zA-Z0-9_]+)/g
  formatted = formatted.replace(mentionRegex, '<span class="bg-blue-100 text-blue-800 rounded px-1">@$1</span>')

  // Hashtags
  const hashtagRegex = /#([a-zA-Z0-9_]+)/g
  formatted = formatted.replace(hashtagRegex, '<a href="/feed/hashtag/$1" class="text-blue-500 underline">#$1</a>')

  return formatted
}

/**
 * Check if typing indicator should be shown
 */
export function shouldShowTypingIndicator(typingStartedAt: string): boolean {
  const typingTimeout = 3000 // 3 seconds
  const now = new Date().getTime()
  const startTime = new Date(typingStartedAt).getTime()
  return now - startTime < typingTimeout
}

/**
 * Sort conversations by last message time
 */
export function sortConversations(conversations: Conversation[]): Conversation[] {
  return [...conversations].sort((a, b) => {
    const timeA = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0
    const timeB = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0
    return timeB - timeA
  })
}

/**
 * Filter conversations
 */
export function filterConversations(
  conversations: Conversation[],
  filters: {
    unreadOnly?: boolean
    pinnedOnly?: boolean
    search?: string
  }
): Conversation[] {
  return conversations.filter((conv) => {
    if (filters.unreadOnly && conv.unreadCount === 0) return false
    if (filters.pinnedOnly && !conv.isPinned) return false
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      return conv.name?.toLowerCase().includes(searchLower) || false
    }
    return true
  })
}

/**
 * Calculate message stats
 */
export function calculateMessageStats(
  messages: Message[],
  conversations: Conversation[]
): MessageStats {
  const totalAttachments = messages.reduce((sum, m) => sum + (m.attachments?.length || 0), 0)
  const totalStorageUsed = messages.reduce((sum, m) => {
    const attachmentSize = m.attachments?.reduce((s, a) => s + a.fileSize, 0) || 0
    return sum + attachmentSize
  }, 0)

  return {
    totalMessages: messages.length,
    totalConversations: conversations.length,
    averageResponseTime: 0, // Would be calculated from read receipts
    mostActiveConversation: conversations.sort((a, b) => (b.unreadCount || 0) - (a.unreadCount || 0))[0]?.id || '',
    totalAttachments,
    storageUsed: Math.round(totalStorageUsed / (1024 * 1024)), // MB
  }
}
