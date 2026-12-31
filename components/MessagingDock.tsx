'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useSyncedImage } from '@/hooks/useSyncedImage'
import {
  ChevronDown,
  MessageSquare,
  Search,
  SlidersHorizontal,
  SquarePen,
  X,
} from 'lucide-react'

interface ApiConversation {
  id: string
  participants: Array<{
    id: string
    name: string | null
    image?: string | null
    email?: string | null
    headline?: string | null
  }>
  lastMessage?: {
    content: string
    createdAt: string
    isInMail?: boolean
  } | null
  updatedAt: string
  archivedAt?: string | null
  unreadCount?: number
  isInMail?: boolean
}

interface DockConversation {
  id: string
  participantId: string
  participantName: string
  participantImage?: string | null
  participantHeadline?: string | null
  lastMessage: string
  lastMessageTime: string
  isArchived: boolean
  unreadCount: number
  isInMail: boolean
}

type MessageFolder = 'focused' | 'other'
type ConversationFilter = 'all' | 'jobs' | 'unread' | 'connections' | 'inmail' | 'starred'

const FILTERS: Array<{ id: ConversationFilter; label: string }> = [
  { id: 'all', label: 'All messages' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'unread', label: 'Unread' },
  { id: 'connections', label: 'Connections' },
  { id: 'inmail', label: 'InMail' },
  { id: 'starred', label: 'Starred' },
]

function ConversationAvatar({
  userId,
  fallbackImage,
  name,
}: {
  userId: string
  fallbackImage?: string | null
  name: string
}) {
  const syncedImage = useSyncedImage(userId, fallbackImage ?? null)
  return (
    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
      {syncedImage ? (
        <Image src={syncedImage} alt="" fill className="object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A66C2] to-slate-700 text-xs font-bold text-white">
          {getInitials(name)}
        </div>
      )}
    </div>
  )
}

function formatConversationTime(dateString: string): string {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  return date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' })
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U'
}

export default function MessagingDock() {
  const { data: session } = useSession()
  const router = useRouter()
  const currentUserId = session?.user?.id
  const syncedOwnImage = useSyncedImage(
    currentUserId ?? null,
    session?.user?.image ?? null
  )
  const [conversations, setConversations] = useState<DockConversation[]>([])
  const [connectionUserIds, setConnectionUserIds] = useState<Set<string>>(new Set())
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set())
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFolder, setActiveFolder] = useState<MessageFolder>('focused')
  const [activeFilter, setActiveFilter] = useState<ConversationFilter>('all')
  const [isExpanded, setIsExpanded] = useState(false)
  const [isVisible, setIsVisible] = useState(true)
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    if (!currentUserId) {
      setConversations([])
      setLoadError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    const loadConversations = async () => {
      try {
        const response = await fetch('/api/messaging/conversations?includeArchived=true&limit=50')
        const data = (await response.json()) as {
          conversations?: ApiConversation[]
          error?: string
        }
        if (!response.ok) throw new Error(data.error || 'Failed to load conversations')
        if (!Array.isArray(data.conversations)) {
          throw new Error('Invalid conversations response')
        }

        const formatted = data.conversations.map((conversation) => {
          const participant =
            conversation.participants.find((person) => person.id !== currentUserId) ||
            conversation.participants[0]
          const name = participant?.name || participant?.email || 'MXLinkin Member'
          return {
            id: conversation.id,
            participantId: participant?.id || conversation.id,
            participantName: name,
            participantImage: participant?.image,
            participantHeadline: participant?.headline,
            lastMessage: conversation.lastMessage?.content || 'No messages yet',
            lastMessageTime: conversation.lastMessage?.createdAt || conversation.updatedAt,
            isArchived: Boolean(conversation.archivedAt),
            unreadCount: conversation.unreadCount || 0,
            isInMail: Boolean(conversation.isInMail || conversation.lastMessage?.isInMail),
          }
        })
        if (!cancelled) {
          setConversations(formatted)
          setLoadError(null)
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load messaging dock conversations:', error)
          setLoadError('Unable to load messages. Please try again shortly.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    setLoading(true)
    void loadConversations()
    const interval = window.setInterval(() => void loadConversations(), 30000)
    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [currentUserId])

  useEffect(() => {
    try {
      const stored = localStorage.getItem('mxlinkin_starred_conversations')
      if (stored) setStarredIds(new Set(JSON.parse(stored) as string[]))
    } catch (error) {
      console.error('Failed to load starred conversations:', error)
    }
  }, [])

  useEffect(() => {
    if (activeFilter !== 'connections' || !currentUserId) return

    let cancelled = false
    const loadConnections = async () => {
      try {
        const response = await fetch('/api/network/connections?limit=50')
        const data = (await response.json()) as {
          connections?: Array<{ fromUserId: string; toUserId: string }>
        }
        if (!response.ok) throw new Error('Failed to load connections')
        if (!cancelled && data.connections) {
          setConnectionUserIds(
            new Set(
              data.connections.map((connection) =>
                connection.fromUserId === currentUserId
                  ? connection.toUserId
                  : connection.fromUserId
              )
            )
          )
        }
      } catch (error) {
        if (!cancelled) console.error('Failed to load messaging dock connections:', error)
      }
    }

    void loadConnections()
    return () => {
      cancelled = true
    }
  }, [activeFilter, currentUserId])

  useEffect(() => {
    const closeOnOutsideClick = () => setShowFilterMenu(false)
    window.addEventListener('click', closeOnOutsideClick)
    return () => window.removeEventListener('click', closeOnOutsideClick)
  }, [])

  const filteredConversations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return conversations.filter((conversation) => {
      if (activeFolder === 'focused' && conversation.isArchived) return false
      if (activeFolder === 'other' && !conversation.isArchived) return false
      if (activeFilter === 'unread' && conversation.unreadCount === 0) return false
      if (activeFilter === 'starred' && !starredIds.has(conversation.id)) return false
      if (activeFilter === 'inmail' && !conversation.isInMail) return false
      if (
        activeFilter === 'connections' &&
        !connectionUserIds.has(conversation.participantId)
      ) {
        return false
      }
      if (
        activeFilter === 'jobs' &&
        !/(recruiter|talent|hiring|sourcer|hr|founder|head of|director|manager|lead|job|apply|application|interview|offer|role|position|vacancy|salary)/i.test(
          `${conversation.participantHeadline || ''} ${conversation.lastMessage}`
        )
      ) {
        return false
      }
      return (
        !query ||
        conversation.participantName.toLowerCase().includes(query) ||
        conversation.lastMessage.toLowerCase().includes(query)
      )
    })
  }, [
    conversations,
    activeFolder,
    activeFilter,
    searchTerm,
    starredIds,
    connectionUserIds,
  ])

  if (!currentUserId) return null

  if (!isVisible) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsVisible(true)
          setIsExpanded(true)
        }}
        className="fixed bottom-0 right-4 z-[60] hidden h-12 w-12 items-center justify-center rounded-t-lg border border-b-0 border-slate-300 bg-white text-[#0A66C2] shadow-lg sm:flex"
        title="Open messaging"
        aria-label="Open messaging"
      >
        <MessageSquare className="h-5 w-5" />
      </button>
    )
  }

  return (
    <div
      className={`fixed bottom-0 right-4 z-[60] hidden w-[320px] flex-col overflow-hidden border border-b-0 border-slate-300 bg-white shadow-[0_-2px_12px_rgba(15,23,42,0.12)] transition-[height] duration-300 ease-in-out sm:flex ${
        isExpanded ? 'h-[min(70vh,520px)]' : 'h-12'
      }`}
    >
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-slate-200 px-3">
        <button
          type="button"
          onClick={() => setIsExpanded((expanded) => !expanded)}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse messaging' : 'Expand messaging'}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]"
        >
          <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-[#0A66C2]">
            {syncedOwnImage ? (
              <Image
                src={syncedOwnImage}
                alt=""
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                {getInitials(session?.user?.name || 'User')}
              </div>
            )}
          </div>
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-slate-900">
            Messaging
          </span>
        </button>
        <button
          type="button"
          onClick={() => router.push('/messaging?newMessage=true')}
          className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#0A66C2]"
          title="New message"
          aria-label="New message"
        >
          <SquarePen className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setIsExpanded((expanded) => !expanded)}
          className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100"
          title={isExpanded ? 'Collapse messaging' : 'Expand messaging'}
          aria-label={isExpanded ? 'Collapse messaging' : 'Expand messaging'}
          aria-expanded={isExpanded}
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${isExpanded ? '' : 'rotate-180'}`}
          />
        </button>
        <button
          type="button"
          onClick={() => {
            setIsVisible(false)
            setIsExpanded(false)
          }}
          className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100"
          title="Close messaging dock"
          aria-label="Close messaging dock"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isExpanded && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 border-b border-slate-200 px-3 pb-2">
            <div className="relative mt-2 flex items-center rounded-md border border-slate-200 bg-[#edf3f8]/70 focus-within:border-[#0A66C2] focus-within:bg-white">
              <Search aria-hidden="true" className="ml-2.5 h-4 w-4 shrink-0 text-slate-500" />
              <input
                type="text"
                placeholder="Search messages"
                aria-label="Search messages"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 pl-2 pr-1 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  setShowFilterMenu((isOpen) => !isOpen)
                }}
                aria-label="Filter conversations"
                aria-expanded={showFilterMenu}
                aria-controls="global-messaging-filter-menu"
                className={`ml-1 rounded-r-md border-l border-slate-200 p-2 text-slate-600 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66C2] ${
                  activeFilter !== 'all' ? 'text-[#0A66C2]' : ''
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
              {showFilterMenu && (
                <div
                  id="global-messaging-filter-menu"
                  role="group"
                  aria-label="Filter conversations"
                  onClick={(event) => event.stopPropagation()}
                  className="absolute right-0 top-full z-[70] mt-1 w-48 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                >
                  {FILTERS.map((filter) => (
                    <button
                      key={filter.id}
                      type="button"
                      onClick={() => {
                        setActiveFilter(filter.id)
                        setShowFilterMenu(false)
                      }}
                      aria-pressed={activeFilter === filter.id}
                      className={`flex min-h-9 w-full items-center px-3 py-2 text-left text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66C2] ${
                        activeFilter === filter.id
                          ? 'bg-[#edf3f8] font-semibold text-[#0A66C2]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-1 flex border-b border-slate-200" role="group" aria-label="Message folders">
              {(['focused', 'other'] as const).map((folder) => {
                const isActive = activeFolder === folder
                return (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setActiveFolder(folder)}
                    aria-pressed={isActive}
                    className={`flex min-h-9 flex-1 items-center justify-center gap-1.5 border-b-2 px-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66C2] ${
                      isActive
                        ? 'border-[#057642] font-semibold text-[#057642]'
                        : 'border-transparent font-medium text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {folder === 'focused' ? 'Focused' : 'Other'}
                    {folder === 'other' &&
                      conversations.some((conversation) => conversation.isArchived && conversation.unreadCount > 0) && (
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

          <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loading ? (
              <p className="p-6 text-center text-xs text-slate-500">Loading conversations...</p>
            ) : loadError ? (
              <p className="p-6 text-center text-xs text-red-600">{loadError}</p>
            ) : filteredConversations.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                {activeFolder === 'other'
                  ? 'Archived conversations will appear here.'
                  : 'No conversations found.'}
              </p>
            ) : (
              filteredConversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() =>
                    router.push(`/messaging?conversationId=${encodeURIComponent(conversation.id)}`)
                  }
                  className="flex w-full items-center gap-2.5 bg-white px-3 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0A66C2]"
                >
                  <ConversationAvatar
                    userId={conversation.participantId}
                    fallbackImage={conversation.participantImage}
                    name={conversation.participantName}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className={`truncate text-xs ${conversation.unreadCount > 0 ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                        {conversation.participantName}
                      </span>
                      <span className="shrink-0 text-[10px] text-slate-500">
                        {formatConversationTime(conversation.lastMessageTime)}
                      </span>
                    </span>
                    <span className={`mt-0.5 block truncate text-[11px] ${conversation.unreadCount > 0 ? 'font-semibold text-slate-800' : 'text-slate-500'}`}>
                      {conversation.lastMessage}
                    </span>
                  </span>
                  {conversation.unreadCount > 0 && (
                    <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[#0A66C2] px-1 text-[9px] font-bold text-white">
                      {conversation.unreadCount}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
