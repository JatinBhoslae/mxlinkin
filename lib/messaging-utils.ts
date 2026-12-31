/**
 * Messaging System Utilities
 * Handles direct messages, conversations, and notifications
 */

export interface Message {
  id: string
  senderId: string
  recipientId: string
  content: string
  createdAt: string
  read: boolean
  edited?: boolean
  attachments?: Array<{
    id: string
    url: string
    type: string
    name: string
  }>
}

export interface Conversation {
  id: string
  participants: Array<{
    id: string
    name: string
    image?: string
    headline?: string
  }>
  lastMessage?: Message
  unreadCount: number
  createdAt: string
  updatedAt: string
  isPinned?: boolean
  isMuted?: boolean
}

export interface MessageThread {
  conversationId: string
  messages: Message[]
  hasMore: boolean
  firstMessageId?: string
}

export interface MessageNotification {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  preview: string
  unreadCount: number
  timestamp: string
}

// Validation

/**
 * Validate message content
 */
export function validateMessage(content: string): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!content || content.trim().length === 0) {
    errors.push('Message cannot be empty')
  }

  if (content.length > 4000) {
    errors.push('Message must be 4000 characters or less')
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Check if message is empty after trim
 */
export function isMessageEmpty(content: string): boolean {
  return !content || content.trim().length === 0
}

// Message Formatting

/**
 * Format message for display
 */
export function formatMessageForDisplay(message: Message): Message {
  return {
    ...message,
    createdAt: new Date(message.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
  }
}

/**
 * Get time since message
 */
export function getTimeSinceMessage(createdAt: string): string {
  const now = new Date()
  const then = new Date(createdAt)
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000)

  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`

  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * Extract links from message
 */
export function extractLinks(content: string): string[] {
  const urlRegex = /(https?:\/\/[^\s]+)/g
  return content.match(urlRegex) || []
}

/**
 * Format message with links and mentions
 */
export function formatMessageContent(content: string): string {
  let formatted = content

  // Format links
  const links = extractLinks(content)
  links.forEach(link => {
    formatted = formatted.replace(link, `<a href="${link}" target="_blank">${link}</a>`)
  })

  return formatted
}

// Conversation Management

/**
 * Group messages by date
 */
export function groupMessagesByDate(messages: Message[]): Map<string, Message[]> {
  const grouped = new Map<string, Message[]>()

  messages.forEach(msg => {
    const date = new Date(msg.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    if (!grouped.has(date)) {
      grouped.set(date, [])
    }
    grouped.get(date)!.push(msg)
  })

  return grouped
}

/**
 * Check if messages are from same user consecutively
 */
export function shouldShowAuthor(
  currentMsg: Message,
  previousMsg: Message | undefined,
  timeThreshold: number = 5 * 60 * 1000
): boolean {
  if (!previousMsg) return true
  if (currentMsg.senderId !== previousMsg.senderId) return true

  const timeDiff = new Date(currentMsg.createdAt).getTime() -
    new Date(previousMsg.createdAt).getTime()

  return timeDiff > timeThreshold
}

/**
 * Sort conversations by last message
 */
export function sortConversationsByRecency(conversations: Conversation[]): Conversation[] {
  return [...conversations].sort((a, b) => {
    const dateA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0
    const dateB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0
    return dateB - dateA
  })
}

/**
 * Filter conversations by search term
 */
export function filterConversations(
  conversations: Conversation[],
  searchTerm: string
): Conversation[] {
  if (!searchTerm) return conversations

  const term = searchTerm.toLowerCase()
  return conversations.filter(conv =>
    conv.participants.some(p => p.name.toLowerCase().includes(term))
  )
}

/**
 * Get conversation partner(s) name
 */
export function getConversationDisplayName(
  conversation: Conversation,
  currentUserId?: string
): string {
  const partners = conversation.participants.filter(p => p.id !== currentUserId)
  if (partners.length === 0) return 'You'
  if (partners.length === 1) return partners[0].name
  if (partners.length === 2) return `${partners[0].name} and ${partners[1].name}`
  return `${partners[0].name}, ${partners[1].name}, +${partners.length - 2}`
}

/**
 * Get conversation preview (last message snippet)
 */
export function getConversationPreview(conversation: Conversation, maxLength: number = 50): string {
  if (!conversation.lastMessage) return 'No messages yet'

  const content = conversation.lastMessage.content
  return content.length > maxLength ? `${content.substring(0, maxLength)}...` : content
}

/**
 * Mark messages as read
 */
export function markMessagesAsRead(messages: Message[]): Message[] {
  return messages.map(msg => ({ ...msg, read: true }))
}

/**
 * Count unread messages in conversation
 */
export function countUnreadMessages(messages: Message[], currentUserId: string): number {
  return messages.filter(msg => !msg.read && msg.senderId !== currentUserId).length
}

/**
 * Get total unread count
 */
export function getTotalUnreadCount(conversations: Conversation[]): number {
  return conversations.reduce((sum, conv) => sum + conv.unreadCount, 0)
}

// Search & Discovery

/**
 * Search messages by keyword
 */
export function searchMessages(
  messages: Message[],
  keyword: string
): Message[] {
  const term = keyword.toLowerCase()
  return messages.filter(msg => msg.content.toLowerCase().includes(term))
}

/**
 * Get recent conversations
 */
export function getRecentConversations(
  conversations: Conversation[],
  limit: number = 10
): Conversation[] {
  return sortConversationsByRecency(conversations).slice(0, limit)
}

/**
 * Get pinned conversations
 */
export function getPinnedConversations(conversations: Conversation[]): Conversation[] {
  return conversations.filter(conv => conv.isPinned)
}

// Notifications

/**
 * Create message notification
 */
export function createMessageNotification(
  message: Message,
  conversationId: string,
  senderName: string,
  unreadCount: number
): MessageNotification {
  return {
    id: `notif-${message.id}`,
    conversationId,
    senderId: message.senderId,
    senderName,
    preview: message.content.substring(0, 100),
    unreadCount,
    timestamp: message.createdAt,
  }
}

/**
 * Check if notification should be shown
 */
export function shouldShowNotification(
  conversation: Conversation,
  isMuted: boolean
): boolean {
  if (isMuted) return false
  return conversation.unreadCount > 0
}

// Typing Status

/**
 * Debounce typing indicator
 */
export function shouldSendTypingIndicator(lastSent: number, threshold: number = 3000): boolean {
  return Date.now() - lastSent > threshold
}

/**
 * Calculate typing timeout
 */
export function getTypingTimeout(threshold: number = 3000): number {
  return threshold + 500
}

// Utilities

/**
 * Check if user is online (based on last activity)
 */
export function isUserOnline(lastActivityTime: string, threshold: number = 5 * 60 * 1000): boolean {
  const now = Date.now()
  const lastActivity = new Date(lastActivityTime).getTime()
  return now - lastActivity < threshold
}

/**
 * Format conversation date
 */
export function formatConversationDate(date: string): string {
  const now = new Date()
  const then = new Date(date)

  if (then.toDateString() === now.toDateString()) {
    return then.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (then.toDateString() === yesterday.toDateString()) {
    return 'Yesterday'
  }

  if (then.getFullYear() === now.getFullYear()) {
    return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })
}

/**
 * Batch messages for display (group consecutive messages from same user)
 */
export function batchMessagesForDisplay(
  messages: Message[]
): Array<{ message: Message; showAuthor: boolean }> {
  return messages.map((msg, index) => ({
    message: msg,
    showAuthor: shouldShowAuthor(msg, messages[index - 1]),
  }))
}
