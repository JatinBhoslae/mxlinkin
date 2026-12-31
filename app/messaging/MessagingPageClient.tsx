'use client'

import { useEffect, useMemo, useState, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import {
  Search,
  SquarePen,
  MoreHorizontal,
  Star,
  Paperclip,
  Image as ImageIcon,
  Smile,
  Send,
  ArrowLeft,
  X,
  MessageSquare,
  Users,
  Loader2,
  FileText,
  Download,
  AlertCircle,
  CheckCheck,
  Archive,
  Trash2,
  BellOff,
  SlidersHorizontal,
  Info,
} from 'lucide-react'
import {
  enqueueOfflineAction,
  getOfflineActionByClientId,
  subscribeOfflineQueue,
} from '@/lib/offlineActionQueue'

interface Participant {
  id: string
  name: string | null
  image?: string | null
  email?: string | null
  headline?: string | null
  company?: string | null
}

interface Attachment {
  id?: string
  fileName: string
  fileUrl: string
  fileSize?: number
  fileType?: string
}

interface ApiMessage {
  id: string
  content: string
  createdAt: string
  status?: string
  author: { id: string; name: string | null; image?: string | null }
  attachments?: Attachment[]
}

interface MessageItem {
  id: string
  senderId: string
  senderName: string
  senderAvatar?: string
  content: string
  timestamp: string
  isOwn: boolean
  attachments?: Attachment[]
  syncStatus?: 'queued' | 'retrying' | 'failed' | 'sent'
  retryAttempts?: number
}

interface ApiConversation {
  id: string
  participants: Participant[]
  lastMessage?: {
    id?: string
    content: string
    createdAt: string
    authorId?: string
    isInMail?: boolean
    author?: { id: string; name: string | null }
  } | null
  isInMail?: boolean
  updatedAt: string
  archivedAt?: string | null
  mutedUntil?: string | null
  isMuted?: boolean
  unreadCount?: number
  isPinned?: boolean
}

interface ConversationItem {
  id: string
  participantId: string
  participantName: string
  participantAvatar?: string
  participantHeadline?: string
  participantCompany?: string
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
  isPinned: boolean
  isArchived: boolean
  isMuted: boolean
  isInMail: boolean
}

interface ConnectionUser {
  id: string
  name: string
  image?: string | null
  headline?: string | null
}

type MessageFolder = 'focused' | 'other'
type FilterTab = 'all' | 'jobs' | 'unread' | 'connections' | 'inmail' | 'starred'

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All messages' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'unread', label: 'Unread' },
  { id: 'connections', label: 'Connections' },
  { id: 'inmail', label: 'InMail' },
  { id: 'starred', label: 'Starred' },
]

const COMMON_EMOJIS = ['👍', '❤️', '👏', '😂', '🎉', '🚀', '🙌', '🔥', '💡', '🤝']

function getInitials(name?: string | null): string {
  if (!name) return 'U'
  return name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function formatConversationTime(dateString: string): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return ''
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round((today.getTime() - msgDate.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }
  if (diffDays === 1) {
    return 'Yesterday'
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  return date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' })
}

function formatMessageTime(dateString: string): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function getDateSeparatorLabel(dateString: string): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const msgDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.round((today.getTime() - msgDate.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })
}

export default function MessagingPageClient() {
  const { data: session } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()

  const currentUserId = session?.user?.id
  const targetUserId = searchParams?.get('userId') ?? null
  const targetConversationId = searchParams?.get('conversationId') ?? null
  const shouldStartNewMessage = searchParams?.get('newMessage') === 'true'

  // Main state
  const [conversations, setConversations] = useState<ConversationItem[]>([])
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined)
  const [messages, setMessages] = useState<MessageItem[]>([])
  const [loadingConversations, setLoadingConversations] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [activeFolder, setActiveFolder] = useState<MessageFolder>('focused')
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all')
  const [searchTerm, setSearchTerm] = useState('')

  // Starring (localStorage persistence)
  const [starredConvIds, setStarredConvIds] = useState<Set<string>>(new Set())

  // Connections (for Connections filter tab)
  const [connectionUserIds, setConnectionUserIds] = useState<Set<string>>(new Set())

  // Dropdown menus
  const [openMenuConvId, setOpenMenuConvId] = useState<string | null>(null)
  const [showHeaderMenu, setShowHeaderMenu] = useState(false)
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [showRightMenu, setShowRightMenu] = useState(false)

  // Composer state
  const [messageContent, setMessageContent] = useState('')
  const pendingShareText=useRef('')
  const [sending, setSending] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [attachments, setAttachments] = useState<Attachment[]>([])

  // New message modal
  const [showNewMessageModal, setShowNewMessageModal] = useState(false)
  const [connectionSearch, setConnectionSearch] = useState('')
  const [connections, setConnections] = useState<ConnectionUser[]>([])
  const [loadingConnections, setLoadingConnections] = useState(false)

  // Pending offline queued messages
  const [, setPendingQueuedMessages] = useState<
    Array<{ clientActionId: string; tempMessageId: string; conversationId: string }>
  >([])

  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to bottom of messages
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // Initialize starred conversations from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('mxlinkin_starred_conversations')
        if (stored) {
          setStarredConvIds(new Set(JSON.parse(stored)))
        }
      } catch (e) {
        console.error('Failed to parse starred conversations', e)
      }
    }
  }, [])

  // Close menus on outside click
  useEffect(() => {
    const handleOutsideClick = () => {
      setOpenMenuConvId(null)
      setShowHeaderMenu(false)
      setShowFilterMenu(false)
      setShowRightMenu(false)
      setShowEmojiPicker(false)
    }
    window.addEventListener('click', handleOutsideClick)
    return () => window.removeEventListener('click', handleOutsideClick)
  }, [])

  // Load 1st-degree connection user IDs for Connections filter tab
  useEffect(() => {
    const loadConnections = async () => {
      if (!currentUserId) return
      try {
        const res = await fetch('/api/network/connections?limit=50')
        const data = await res.json()
        if (res.ok && data?.connections) {
          const ids = new Set<string>()
          data.connections.forEach(
            (c: { fromUserId: string; toUserId: string }) => {
              if (c.fromUserId === currentUserId) ids.add(c.toUserId)
              else ids.add(c.fromUserId)
            }
          )
          setConnectionUserIds(ids)
        }
      } catch (err) {
        console.error('Failed to load connections:', err)
      }
    }
    void loadConnections()
  }, [currentUserId])

  // Selected conversation object
  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId),
    [conversations, selectedId]
  )

  // Start conversation with user
  const startConversationWithUser = useCallback(async (userId: string) => {
    try {
      const res = await fetch('/api/messaging/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participantId: userId }),
      })
      const data = await res.json()
      if (res.ok && data?.id) {
        setShowNewMessageModal(false)
        setSelectedId(data.id)
        if(pendingShareText.current){setMessageContent(pendingShareText.current);pendingShareText.current=""}
      }
    } catch (err) {
      console.error('Failed to start conversation:', err)
    }
  }, [])

  // 1. Fetch conversations from real API
  const fetchConversations = useCallback(async () => {
    if (!currentUserId) return
    try {
      setLoadingConversations(true)
      const res = await fetch('/api/messaging/conversations?includeArchived=true')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load conversations')

      const formatted: ConversationItem[] = (data.conversations as ApiConversation[]).map((conv) => {
        const otherParticipant =
          conv.participants.find((p) => p.id !== currentUserId) || conv.participants[0]
        const participantName = otherParticipant?.name || otherParticipant?.email || 'MXLinkin Member'
        const lastMessageText = conv.lastMessage?.content || 'No messages yet'
        const lastMessageTime = conv.lastMessage?.createdAt || conv.updatedAt

        return {
          id: conv.id,
          participantId: otherParticipant?.id || conv.id,
          participantName,
          participantAvatar: otherParticipant?.image || undefined,
          participantHeadline: otherParticipant?.headline || undefined,
          participantCompany: otherParticipant?.company || undefined,
          lastMessage: lastMessageText,
          lastMessageTime,
          unreadCount: conv.unreadCount || 0,
          isPinned: Boolean(conv.isPinned),
          isArchived: Boolean(conv.archivedAt),
          isMuted: Boolean(conv.isMuted),
          isInMail: Boolean(conv.isInMail || conv.lastMessage?.isInMail),
        }
      })

      setConversations(formatted)

      // Initial selection logic
      if (targetConversationId) {
        const found = formatted.find((c) => c.id === targetConversationId)
        if (found) setSelectedId(found.id)
      } else if (targetUserId) {
        const found = formatted.find((c) => c.participantId === targetUserId)
        if (found) {
          setSelectedId(found.id)
        } else {
          void startConversationWithUser(targetUserId)
        }
      } else if (!selectedId && formatted.length > 0) {
        const firstActive = formatted.find((c) => !c.isArchived) || formatted[0]
        if (firstActive) setSelectedId(firstActive.id)
      }

      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations')
    } finally {
      setLoadingConversations(false)
    }
  }, [currentUserId, targetConversationId, targetUserId, selectedId, startConversationWithUser])

  // 2. Fetch messages for selected conversation
  const fetchMessages = useCallback(async (conversationId: string) => {
    if (!currentUserId || !conversationId) return
    try {
      setLoadingMessages(true)
      const res = await fetch(`/api/messaging/conversations/${conversationId}/messages`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load messages')

      const formatted: MessageItem[] = (data.messages as ApiMessage[]).map((msg) => ({
        id: msg.id,
        senderId: msg.author.id,
        senderName: msg.author.name || 'User',
        senderAvatar: msg.author.image || undefined,
        content: msg.content,
        timestamp: msg.createdAt,
        isOwn: msg.author.id === currentUserId,
        attachments: msg.attachments || [],
      }))

      setMessages(formatted)

      // Clear unread badge locally and sync with read-all API
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      )
      void fetch(`/api/messaging/conversations/${conversationId}/read-all`, { method: 'POST' }).catch(() => {})

      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load messages')
    } finally {
      setLoadingMessages(false)
    }
  }, [currentUserId])

  // Initial load
  useEffect(() => {
    if (currentUserId) {
      void fetchConversations()
    }
  }, [currentUserId, fetchConversations])

  // Load messages whenever selected conversation changes
  useEffect(() => {
    if (selectedId) {
      void fetchMessages(selectedId)
    }
  }, [selectedId, fetchMessages])

  // Listen for offline queue changes and reconcile
  useEffect(() => {
    return subscribeOfflineQueue(() => {
      setPendingQueuedMessages((currentQueue) => {
        if (currentQueue.length === 0) return currentQueue
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.syncStatus === 'queued' && msg.id.startsWith('queued-')) {
              const clientActionId = msg.id.replace('queued-', '')
              const action = getOfflineActionByClientId(clientActionId)
              if (!action) {
                return { ...msg, syncStatus: 'sent' }
              }
              if (action.state === 'failed') {
                return { ...msg, syncStatus: 'failed' }
              }
            }
            return msg
          })
        )
        return currentQueue.filter((item) => Boolean(getOfflineActionByClientId(item.clientActionId)))
      })
    })
  }, [])

  // Load connections for New Message modal
  const fetchConnections = useCallback(async () => {
    try {
      setLoadingConnections(true)
      const res = await fetch('/api/network/connections?limit=40')
      const data = await res.json()
      if (res.ok && data.connections) {
        const mapped: ConnectionUser[] = data.connections.map((c: {
          fromUser: { id: string; name: string; image?: string | null; profile?: { headline?: string | null } }
          toUser: { id: string; name: string; image?: string | null; profile?: { headline?: string | null } }
          fromUserId: string
        }) => {
          const user = c.fromUserId === currentUserId ? c.toUser : c.fromUser
          return {
            id: user.id,
            name: user.name || 'MXLinkin Member',
            image: user.image,
            headline: user.profile?.headline || null,
          }
        })
        setConnections(mapped)
      }
    } catch (err) {
      console.error('Failed to load connections:', err)
    } finally {
      setLoadingConnections(false)
    }
  }, [currentUserId])

  useEffect(() => {
    if (!shouldStartNewMessage) return
    setShowNewMessageModal(true)
    // QA: prefill shared profile/newsletter text for review; never send automatically.
    const text=searchParams?.get('text'); pendingShareText.current=text?.slice(0,2000)||''
    void fetchConnections()
    router.replace('/messaging')
  }, [shouldStartNewMessage, fetchConnections, router, searchParams])

  // Toggle star persistence
  const handleToggleStar = (convId: string) => {
    setStarredConvIds((prev) => {
      const next = new Set(prev)
      if (next.has(convId)) {
        next.delete(convId)
      } else {
        next.add(convId)
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          'mxlinkin_starred_conversations',
          JSON.stringify(Array.from(next))
        )
      }
      return next
    })
  }

  // Toggle unread state
  const handleToggleUnread = async (convId: string) => {
    const target = conversations.find((c) => c.id === convId)
    if (!target) return
    const nextUnread = target.unreadCount > 0 ? 0 : 1
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unreadCount: nextUnread } : c))
    )
    if (nextUnread === 0) {
      await fetch(`/api/messaging/conversations/${convId}/read-all`, { method: 'POST' }).catch(() => {})
    }
    setOpenMenuConvId(null)
  }

  // Mark all conversations as read
  const handleMarkAllAsRead = async () => {
    const unreadConvs = conversations.filter((c) => c.unreadCount > 0)
    setConversations((prev) => prev.map((c) => ({ ...c, unreadCount: 0 })))
    await Promise.all(
      unreadConvs.map((c) =>
        fetch(`/api/messaging/conversations/${c.id}/read-all`, { method: 'POST' }).catch(() => {})
      )
    )
  }

  // Mute / unmute conversation
  const handleMuteConversation = async (convId: string) => {
    const target = conversations.find((c) => c.id === convId)
    if (!target) return
    try {
      const res = await fetch(`/api/messaging/conversations/${convId}/mute`, {
        method: target.isMuted ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hours: 24 }),
      })
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, isMuted: !c.isMuted } : c))
        )
      }
    } catch (err) {
      console.error('Mute error:', err)
    } finally {
      setShowRightMenu(false)
    }
  }

  // Archive conversation
  const handleArchiveConversation = async (convId: string) => {
    const target = conversations.find((c) => c.id === convId)
    if (!target) return
    try {
      const res = await fetch(`/api/messaging/conversations/${convId}/archive`, {
        method: target.isArchived ? 'DELETE' : 'POST',
      })
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, isArchived: !c.isArchived } : c))
        )
      }
    } catch (err) {
      console.error('Archive error:', err)
    } finally {
      setOpenMenuConvId(null)
      setShowRightMenu(false)
    }
  }

  // Delete conversation
  const handleDeleteConversation = async (convId: string) => {
    try {
      const res = await fetch(`/api/messaging/conversations/${convId}/archive`, {
        method: 'POST',
      })
      if (res.ok) {
        const next = conversations.filter((c) => c.id !== convId)
        setConversations(next)
        if (selectedId === convId) {
          setSelectedId(next[0]?.id)
        }
      }
    } catch (err) {
      console.error('Delete error:', err)
    } finally {
      setOpenMenuConvId(null)
      setShowRightMenu(false)
    }
  }

  // Send Message
  const handleSendMessage = async () => {
    if (!selectedId || (!messageContent.trim() && attachments.length === 0)) return

    const normalizedContent = messageContent.trim() || 'Sent an attachment'
    const messageAttachments = [...attachments]

    setMessageContent('')
    setAttachments([])
    setSending(true)

    // Offline queue fallback
    const enqueueMessage = (clientActionId: string) => {
      const tempMessageId = `queued-${clientActionId}`

      enqueueOfflineAction({
        type: 'send_message',
        endpoint: `/api/messaging/conversations/${selectedId}/messages`,
        method: 'POST',
        payload: {
          content: normalizedContent,
          type: 'text',
          clientActionId,
        },
      })

      const optimisticMessage: MessageItem = {
        id: tempMessageId,
        senderId: currentUserId || 'current-user',
        senderName: session?.user?.name || 'You',
        senderAvatar: session?.user?.image || undefined,
        content: normalizedContent,
        timestamp: new Date().toISOString(),
        isOwn: true,
        attachments: messageAttachments,
        syncStatus: 'queued',
        retryAttempts: 0,
      }

      setMessages((prev) => [...prev, optimisticMessage])
      setPendingQueuedMessages((prev) => [
        ...prev,
        { clientActionId, tempMessageId, conversationId: selectedId },
      ])
    }

    if (!navigator.onLine) {
      const clientActionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      enqueueMessage(clientActionId)
      setSending(false)
      return
    }

    try {
      const res = await fetch(`/api/messaging/conversations/${selectedId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: normalizedContent,
          type: 'text',
          attachments: messageAttachments.length > 0 ? messageAttachments : undefined,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to send message')

      const newMessage: MessageItem = {
        id: data.id,
        senderId: data.author?.id || currentUserId || 'current-user',
        senderName: data.author?.name || 'You',
        senderAvatar: data.author?.image || undefined,
        content: data.content,
        timestamp: data.createdAt,
        isOwn: true,
        attachments: data.attachments || messageAttachments,
      }

      setMessages((prev) => [...prev, newMessage])

      // Update conversation lastMessage and bump to top
      setConversations((prev) => {
        const target = prev.find((c) => c.id === selectedId)
        if (!target) return prev
        const updated = {
          ...target,
          lastMessage: normalizedContent,
          lastMessageTime: new Date().toISOString(),
        }
        return [updated, ...prev.filter((c) => c.id !== selectedId)]
      })

      setError(null)
    } catch (err) {
      console.error('Send message error:', err)
      setError('Failed to send message. Please try again.')
    } finally {
      setSending(false)
      if (textareaRef.current) textareaRef.current.focus()
    }
  }

  // Handle file select
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev,
          {
            fileName: file.name,
            fileUrl: reader.result as string,
            fileSize: file.size,
            fileType: file.type,
          },
        ])
      }
      reader.readAsDataURL(file)
    })
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  // Filtered conversation list
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (activeFolder === 'focused' && c.isArchived) return false
      if (activeFolder === 'other' && !c.isArchived) return false

      // Additional conversation filters
      if (activeFilter === 'unread' && c.unreadCount === 0) return false
      if (activeFilter === 'starred' && !starredConvIds.has(c.id)) return false
      if (activeFilter === 'inmail' && !c.isInMail) return false
      if (activeFilter === 'connections' && !connectionUserIds.has(c.participantId)) return false
      if (activeFilter === 'jobs') {
        const headlineMatches = /(recruiter|talent|hiring|sourcer|hr|founder|head of|director|manager|lead)/i.test(
          c.participantHeadline || ''
        )
        const messageMatches = /(job|apply|application|interview|offer|hiring|role|position|vacancy|salary)/i.test(
          c.lastMessage || ''
        )
        if (!headlineMatches && !messageMatches) return false
      }

      // Search query filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase()
        return (
          c.participantName.toLowerCase().includes(query) ||
          c.lastMessage.toLowerCase().includes(query)
        )
      }
      return true
    })
  }, [conversations, activeFolder, activeFilter, searchTerm, starredConvIds, connectionUserIds])

  // Total unread count across all conversations
  const totalUnreadCount = useMemo(() => {
    return conversations.reduce((acc, c) => acc + (c.unreadCount > 0 ? 1 : 0), 0)
  }, [conversations])

  const otherUnreadCount = useMemo(() => {
    return conversations.reduce(
      (acc, c) => acc + (c.isArchived && c.unreadCount > 0 ? 1 : 0),
      0
    )
  }, [conversations])

  const folderUnreadCount =
    activeFolder === 'other' ? otherUnreadCount : totalUnreadCount - otherUnreadCount
  // Filtered connections in New Message modal
  const filteredConnections = useMemo(() => {
    if (!connectionSearch.trim()) return connections
    const q = connectionSearch.toLowerCase()
    return connections.filter((c) => c.name.toLowerCase().includes(q))
  }, [connections, connectionSearch])

  // Group messages by date
  const groupedMessages = useMemo(() => {
    const groups: Array<{ dateLabel: string; items: MessageItem[] }> = []
    let currentLabel = ''
    let currentGroup: MessageItem[] = []

    messages.forEach((msg) => {
      const label = getDateSeparatorLabel(msg.timestamp)
      if (label !== currentLabel) {
        if (currentGroup.length > 0) {
          groups.push({ dateLabel: currentLabel, items: currentGroup })
        }
        currentLabel = label
        currentGroup = [msg]
      } else {
        currentGroup.push(msg)
      }
    })

    if (currentGroup.length > 0) {
      groups.push({ dateLabel: currentLabel, items: currentGroup })
    }

    return groups
  }, [messages])

  return (
    <div className="mx-auto max-w-[1128px] w-full h-[calc(100vh-88px)] min-h-[560px] sm:h-[calc(100vh-96px)] flex overflow-hidden rounded-lg border border-[#D7D9DC] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
      {/* ============================================================== */}
      {/* 1. LEFT PANEL – CONVERSATION LIST                              */}
      {/* ============================================================== */}
      <div
        className={`${
          selectedId ? 'hidden md:flex' : 'flex'
        } w-full md:w-[300px] lg:w-[320px] xl:w-[330px] flex-shrink-0 flex-col border-r border-slate-200 bg-white h-full overflow-hidden`}
      >
        {/* Header */}
        <div className="border-b border-slate-200 px-2.5 sm:px-3 py-2.5 shrink-0">
          {/* Top row: Messaging + Options/Compose */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Messaging</h2>

            {/* Right action icons */}
            <div className="flex items-center gap-0.5 shrink-0">
              {/* Three-dot dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setShowHeaderMenu(!showHeaderMenu)
                  }}
                  className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
                  title="More options"
                >
                  <MoreHorizontal className="h-4.5 w-4.5" />
                </button>
                {showHeaderMenu && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-8 z-30 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        void handleMarkAllAsRead()
                        setShowHeaderMenu(false)
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 transition"
                    >
                      <CheckCheck className="h-4 w-4 text-slate-400" />
                      <span>Mark all as read</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolder('focused')
                        setActiveFilter('all')
                        setShowHeaderMenu(false)
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 transition"
                    >
                      <MessageSquare className="h-4 w-4 text-slate-400" />
                      <span>Focused messages</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Compose New Message button */}
              <button
                type="button"
                onClick={() => {
                  setShowNewMessageModal(true)
                  void fetchConnections()
                }}
                className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#0A66C2] transition"
                title="New message"
                aria-label="New message"
              >
                <SquarePen className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>

          {/* Search and advanced conversation filters */}
          <div className="relative mt-2 flex items-center rounded-md border border-slate-200 bg-[#edf3f8]/70 transition focus-within:border-[#0A66C2] focus-within:bg-white">
            <Search aria-hidden="true" className="ml-2.5 h-4 w-4 shrink-0 text-slate-500" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search messages"
              aria-label="Search messages"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="min-w-0 flex-1 bg-transparent py-2 pl-2 pr-1 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-hidden"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
                title="Clear search"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setShowFilterMenu((isOpen) => !isOpen)
              }}
              aria-label="Filter conversations"
              aria-expanded={showFilterMenu}
              aria-pressed={activeFilter !== 'all'}
              aria-controls="conversation-filter-menu"
              className={`ml-1 rounded-r-md border-l border-slate-200 p-2 text-slate-600 transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66C2] ${
                activeFilter !== 'all' ? 'text-[#0A66C2]' : ''
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
            {showFilterMenu && (
              <div
                id="conversation-filter-menu"
                role="group"
                aria-label="Filter conversations"
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
              >
                {FILTER_TABS.map((filter) => {
                  const isActive = activeFilter === filter.id
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => {
                        setActiveFilter(filter.id)
                        setShowFilterMenu(false)
                      }}
                      aria-pressed={isActive}
                      className={`flex min-h-9 w-full items-center justify-between px-3 py-2 text-left text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66C2] ${
                        isActive
                          ? 'bg-[#edf3f8] font-semibold text-[#0A66C2]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{filter.label}</span>
                      {filter.id === 'unread' && folderUnreadCount > 0 && (
                        <span className="rounded-full bg-[#0A66C2] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {folderUnreadCount}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1" aria-label="Message filters">
            {FILTER_TABS.map((filter) => (
              <button key={filter.id} type="button" onClick={() => setActiveFilter(filter.id)} aria-pressed={activeFilter === filter.id} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${activeFilter === filter.id ? 'border-[#057642] bg-[#057642] text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-100'}`}>
                {filter.label}
              </button>
            ))}
          </div>

          {/* Focused and Other message folders */}
          <div
            role="group"
            aria-label="Message folders"
            className="mt-2 flex border-b border-slate-200"
          >
            {(['focused', 'other'] as const).map((folder) => {
              const isActive = activeFolder === folder
              return (
                <button
                  key={folder}
                  type="button"
                  onClick={() => setActiveFolder(folder)}
                  aria-pressed={isActive}
                  aria-label={
                    folder === 'other' && otherUnreadCount > 0
                      ? `Other, ${otherUnreadCount} unread archived conversations`
                      : `${folder === 'focused' ? 'Focused' : 'Other'} conversations`
                  }
                  className={`relative flex min-h-10 flex-1 items-center justify-center gap-1.5 border-b-2 px-3 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66C2] ${
                    isActive
                      ? 'border-[#057642] font-semibold text-[#057642]'
                      : 'border-transparent font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span>{folder === 'focused' ? 'Focused' : 'Other'}</span>
                  {folder === 'other' && otherUnreadCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#0A66C2]"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Conversation Items List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loadingConversations ? (
            <div className="p-8 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0A66C2] mb-2" />
              <p className="text-xs text-slate-500">Loading conversations...</p>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center">
              <MessageSquare className="mx-auto h-10 w-10 text-slate-300 mb-2" />
              <p className="text-xs font-semibold text-slate-700">No conversations found</p>
              <p className="text-[11px] text-slate-500 mt-1 max-w-[200px] mx-auto">
                {activeFilter === 'unread'
                  ? 'You have no unread messages.'
                  : activeFilter === 'starred'
                  ? 'You have no starred conversations.'
                  : activeFilter === 'inmail'
                  ? 'No InMail messages found.'
                  : activeFilter === 'jobs'
                  ? 'No job-related conversations found.'
                  : activeFilter === 'connections'
                  ? 'No messages with your 1st-degree connections yet.'
                  : activeFolder === 'other'
                  ? 'Archived conversations will appear here.'
                  : 'Reach out to your connections to start messaging.'}
              </p>
              {activeFolder === 'focused' && activeFilter === 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setShowNewMessageModal(true)
                    void fetchConnections()
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-2xs"
                >
                  <SquarePen className="h-3.5 w-3.5" />
                  <span>New Message</span>
                </button>
              )}
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = selectedId === conv.id
              const isStarred = starredConvIds.has(conv.id)
              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    setSelectedId(conv.id)
                    if (conv.unreadCount > 0) {
                      void fetch(`/api/messaging/conversations/${conv.id}/read-all`, { method: 'POST' }).catch(() => {})
                      setConversations((prev) =>
                        prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
                      )
                    }
                  }}
                  className={`group relative flex items-start gap-3 p-3 transition-colors cursor-pointer border-l-4 ${
                    isSelected
                      ? 'border-l-[#0A66C2] bg-blue-50/50'
                      : 'border-l-transparent hover:bg-slate-50/80'
                  }`}
                >
                  {/* Avatar with online status */}
                  <div className="relative h-12 w-12 shrink-0">
                    <div className="h-full w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                      {conv.participantAvatar ? (
                        <Image
                          src={conv.participantAvatar}
                          alt={conv.participantName}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A66C2] to-slate-700 text-xs font-bold text-white">
                          {getInitials(conv.participantName)}
                        </div>
                      )}
                    </div>
                    {/* Active status indicator green dot */}
                    <span
                      className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white ring-1 ring-white"
                      title="Active now"
                    />
                  </div>

                  {/* Text details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-1">
                      <h4
                        className={`text-xs sm:text-sm truncate ${
                          conv.unreadCount > 0 ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'
                        }`}
                      >
                        {conv.participantName}
                      </h4>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatConversationTime(conv.lastMessageTime)}
                      </span>
                    </div>

                    <p
                      className={`text-xs mt-0.5 truncate ${
                        conv.unreadCount > 0
                          ? 'font-bold text-slate-900'
                          : 'text-slate-500'
                      }`}
                    >
                      {conv.lastMessage}
                    </p>
                  </div>

                  {/* Indicators & Hover Action Menu */}
                  <div className="flex flex-col items-end justify-between self-stretch shrink-0 gap-1">
                    <div className="flex items-center gap-1.5">
                      {/* Star icon */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleToggleStar(conv.id)
                        }}
                        className={`rounded p-0.5 transition ${
                          isStarred
                            ? 'text-amber-500'
                            : 'text-slate-300 opacity-0 group-hover:opacity-100 hover:text-amber-500'
                        }`}
                        title={isStarred ? 'Unstar' : 'Star'}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            isStarred ? 'fill-amber-400 text-amber-500' : ''
                          }`}
                        />
                      </button>

                      {/* Unread dot */}
                      {conv.unreadCount > 0 && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[#0A66C2]" />
                      )}
                    </div>

                    {/* Quick Menu */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setOpenMenuConvId(openMenuConvId === conv.id ? null : conv.id)
                        }}
                        className="rounded p-1 text-slate-400 opacity-0 group-hover:opacity-100 hover:bg-slate-200 hover:text-slate-700 transition"
                      >
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </button>

                      {openMenuConvId === conv.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-6 z-20 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleStar(conv.id)}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                          >
                            <Star className="h-3.5 w-3.5 text-amber-500" />
                            <span>{isStarred ? 'Unstar' : 'Star'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleUnread(conv.id)}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                          >
                            <CheckCheck className="h-3.5 w-3.5 text-slate-400" />
                            <span>{conv.unreadCount > 0 ? 'Mark as read' : 'Mark as unread'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchiveConversation(conv.id)}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                          >
                            <Archive className="h-3.5 w-3.5 text-slate-400" />
                            <span>{conv.isArchived ? 'Unarchive' : 'Archive'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteConversation(conv.id)}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. RIGHT PANEL – CHAT WINDOW                                   */}
      {/* ============================================================== */}
      <div
        className={`${
          selectedId ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col min-w-0 bg-white h-full overflow-hidden`}
      >
        {!selectedConversation ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-[#0A66C2] mb-3 shadow-2xs">
              <MessageSquare className="h-8 w-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Your messages</h3>
            <p className="mt-1 text-xs text-slate-500 max-w-xs leading-relaxed">
              Select an existing chat or start a new conversation with one of your connections.
            </p>
            <button
              type="button"
              onClick={() => {
                setShowNewMessageModal(true)
                void fetchConnections()
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-xs"
            >
              <SquarePen className="h-4 w-4" />
              <span>New Message</span>
            </button>
          </div>
        ) : (
          <>
            {/* A. Chat Header */}
            <div className="border-b border-slate-200 px-4 py-2.5 bg-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {/* Mobile Back Button */}
                <button
                  type="button"
                  onClick={() => setSelectedId(undefined)}
                  className="md:hidden rounded-full p-1.5 text-slate-600 hover:bg-slate-100 transition mr-1"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                {/* Details */}
                <div className="min-w-0">
                  <Link
                    href={selectedConversation.participantId ? `/profile?userId=${selectedConversation.participantId}` : '/profile'}
                    className="text-sm font-bold text-slate-900 hover:text-[#0A66C2] hover:underline truncate block"
                  >
                    {selectedConversation.participantName}
                  </Link>
                  {selectedConversation.participantHeadline && (
                    <p className="text-[11px] text-slate-500 truncate line-clamp-1">
                      {selectedConversation.participantHeadline}
                    </p>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  className="hidden sm:inline-flex rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0A66C2] transition"
                  title="Conversation information"
                  aria-label="Conversation information"
                >
                  <Info className="h-4.5 w-4.5" />
                </button>
                {/* Star button */}
                <button
                  type="button"
                  onClick={() => handleToggleStar(selectedConversation.id)}
                  className="rounded-full p-2 text-slate-500 hover:bg-slate-100 transition"
                  title={starredConvIds.has(selectedConversation.id) ? 'Unstar conversation' : 'Star conversation'}
                >
                  <Star
                    className={`h-4.5 w-4.5 ${
                      starredConvIds.has(selectedConversation.id)
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-400 hover:text-amber-500'
                    }`}
                  />
                </button>

                {/* Options menu dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowRightMenu(!showRightMenu)
                    }}
                    className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition"
                    title="More actions"
                  >
                    <MoreHorizontal className="h-4.5 w-4.5" />
                  </button>

                  {showRightMenu && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 top-8 z-30 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          void handleToggleUnread(selectedConversation.id)
                          setShowRightMenu(false)
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        <CheckCheck className="h-4 w-4 text-slate-400" />
                        <span>Mark as unread</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMuteConversation(selectedConversation.id)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        <BellOff className="h-4 w-4 text-slate-400" />
                        <span>{selectedConversation.isMuted ? 'Unmute' : 'Mute notifications'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleArchiveConversation(selectedConversation.id)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        <Archive className="h-4 w-4 text-slate-400" />
                        <span>{selectedConversation.isArchived ? 'Unarchive' : 'Archive'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteConversation(selectedConversation.id)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                        <span>Delete conversation</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Error notice */}
            {error && (
              <div className="flex items-center gap-2 bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* B. Message Thread Area */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-slate-50/40">
              {loadingMessages ? (
                <div className="py-12 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0A66C2] mb-2" />
                  <p className="text-xs text-slate-500">Loading messages...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#0A66C2] mb-2">
                    <MessageSquare className="h-6 w-6" />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-800">
                    Say hello to {selectedConversation.participantName}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    Start the conversation by sending a message below.
                  </p>
                </div>
              ) : (
                groupedMessages.map((group) => (
                  <div key={group.dateLabel} className="space-y-3">
                    {/* Date separator */}
                    <div className="flex items-center my-3">
                      <div className="flex-1 border-t border-slate-200" />
                      <span className="px-3 text-[11px] font-semibold text-slate-400">
                        {group.dateLabel}
                      </span>
                      <div className="flex-1 border-t border-slate-200" />
                    </div>

                    {/* Messages in this date bucket */}
                    {group.items.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex items-start gap-2.5 ${
                          msg.isOwn ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {/* Received avatar */}
                        {!msg.isOwn && (
                          <div className="relative mt-0.5 h-8 w-8 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                            {msg.senderAvatar ? (
                              <Image
                                src={msg.senderAvatar}
                                alt={msg.senderName}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-slate-300 text-[10px] font-bold text-slate-700">
                                {getInitials(msg.senderName)}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Bubble */}
                        <div
                          className={`flex flex-col ${
                            msg.isOwn ? 'items-end' : 'items-start'
                          } max-w-[80%] sm:max-w-[70%]`}
                        >
                          <div
                            className={`rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-2xs ${
                              msg.isOwn
                                ? 'rounded-tr-xs bg-[#0A66C2] text-white'
                                : 'rounded-tl-xs bg-white text-slate-900 border border-slate-200'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                            {/* Attachments rendering */}
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="mt-2 space-y-1.5 pt-1.5 border-t border-white/20">
                                {msg.attachments.map((att, idx) => (
                                  <div
                                    key={idx}
                                    className={`flex items-center justify-between gap-2 rounded-lg p-2 text-xs ${
                                      msg.isOwn ? 'bg-white/10' : 'bg-slate-50 border border-slate-200'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 truncate">
                                      <FileText className="h-4 w-4 shrink-0" />
                                      <span className="truncate">{att.fileName}</span>
                                    </div>
                                    <a
                                      href={att.fileUrl}
                                      download={att.fileName}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="p-1 hover:opacity-80"
                                      title="Download attachment"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                    </a>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Timestamp */}
                          <span className="text-[10px] text-slate-400 mt-1 px-1">
                            {formatMessageTime(msg.timestamp)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* C. Message Composer */}
            <div className="border-t border-slate-200 bg-white p-3 shrink-0">
              {/* Attachments preview */}
              {attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {attachments.map((att, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#0A66C2]" />
                      <span className="max-w-[140px] truncate">{att.fileName}</span>
                      <button
                        type="button"
                        onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Text input area */}
              <div className="rounded-xl border border-slate-300 bg-white focus-within:border-[#0A66C2] focus-within:ring-1 focus-within:ring-[#0A66C2] transition p-2">
                <textarea
                  ref={textareaRef}
                  rows={2}
                  value={messageContent}
                  onChange={(e) => setMessageContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      void handleSendMessage()
                    }
                  }}
                  placeholder="Write a message..."
                  className="w-full resize-none border-0 bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
                />

                {/* Toolbar */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <div className="relative flex items-center gap-1">
                    {/* Attachment file button */}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileSelect}
                      multiple
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0A66C2] transition"
                      title="Attach file"
                    >
                      <Paperclip className="h-4 w-4" />
                    </button>

                    {/* Image file button */}
                    <input
                      type="file"
                      ref={imageInputRef}
                      accept="image/*"
                      onChange={handleFileSelect}
                      multiple
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0A66C2] transition"
                      title="Attach image"
                    >
                      <ImageIcon className="h-4 w-4" />
                    </button>

                    {/* Emoji button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowEmojiPicker(!showEmojiPicker)
                      }}
                      className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0A66C2] transition"
                      title="Insert emoji"
                    >
                      <Smile className="h-4 w-4" />
                    </button>

                    {/* Quick emoji popover */}
                    {showEmojiPicker && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute bottom-9 left-0 z-30 flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                      >
                        {COMMON_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              setMessageContent((prev) => prev + emoji)
                              setShowEmojiPicker(false)
                            }}
                            className="rounded-lg p-1 text-base hover:bg-slate-100 transition"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Send Button */}
                  <button
                    type="button"
                    disabled={(!messageContent.trim() && attachments.length === 0) || sending}
                    onClick={() => void handleSendMessage()}
                    className="flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Send</span>
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* 3. NEW MESSAGE MODAL                                           */}
      {/* ============================================================== */}
      {showNewMessageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-white">
              <h3 className="text-sm font-bold text-slate-900">New message</h3>
              <button
                type="button"
                onClick={() => {pendingShareText.current="";setShowNewMessageModal(false)}}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Connection Search Input */}
            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Type a connection's name..."
                  value={connectionSearch}
                  onChange={(e) => setConnectionSearch(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0A66C2] focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            {/* Connections List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 p-2">
              {loadingConnections ? (
                <div className="py-8 text-center">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#0A66C2] mb-1" />
                  <p className="text-xs text-slate-500">Loading your connections...</p>
                </div>
              ) : filteredConnections.length === 0 ? (
                <div className="py-8 text-center">
                  <Users className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                  <p className="text-xs font-semibold text-slate-700">No connections found</p>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[200px] mx-auto">
                    Connect with professionals on MXLinkin to message them directly.
                  </p>
                </div>
              ) : (
                filteredConnections.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => void startConversationWithUser(user.id)}
                    className="flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition hover:bg-blue-50/60"
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                      {user.image ? (
                        <Image src={user.image} alt={user.name} fill className="object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A66C2] to-slate-700 text-xs font-bold text-white">
                          {getInitials(user.name)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-slate-900 truncate">{user.name}</h4>
                      {user.headline && (
                        <p className="text-[11px] text-slate-500 truncate">{user.headline}</p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
