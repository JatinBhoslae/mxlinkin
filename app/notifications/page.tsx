'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import {
  Bell,
  CheckCheck,
  Loader2,
  ChevronRight,
  MoreHorizontal,
  Trash2,
  Eye,
  EyeOff,
  Briefcase,
  ShieldCheck,
  MessageSquare,
  Heart,
  UserPlus,
  BookOpen,
  Sparkles,
} from 'lucide-react'
import { NotificationType } from '@prisma/client'
import { CollaborationNotificationActions } from '@/components/CollaborationNotificationActions'

interface NotificationData {
  id: string
  type: NotificationType
  title?: string
  message?: string
  read: boolean
  createdAt: string
  data?: {
    actorId?: string
    actorName?: string
    actorImage?: string
    postId?: string
    postPreview?: string
    commentText?: string
    commentsCount?: number
    reactionsCount?: number
    reactionType?: string
    headline?: string
    location?: string
    jobId?: string
    applicationId?: string
    companyName?: string
    companyLogo?: string
    conversationId?: string
    content?: string
    messagePreview?: string
    isMention?: boolean
    mentionId?: string
    type?: string
    title?: string
    message?: string
    link?: string
    [key: string]: unknown
  } | null
  actor?: {
    id: string
    name: string
    image?: string
  }
  user?: {
    id: string
    name: string | null
    image?: string | null
  }
  link?: string
}

interface NotificationsResponse {
  notifications: NotificationData[]
  total: number
  unreadCount: number
  hasMore: boolean
}

interface UserProfileData {
  id?: string
  name?: string | null
  image?: string | null
  headline?: string | null
  currentPosition?: string | null
  location?: string | null
  company?: string | null
  companyLogo?: string | null
  bannerUrl?: string | null
  experiences?: Array<{
    title: string
    company: string
    isCurrent: boolean
  }>
}

type FilterTab = 'all' | 'jobs' | 'posts' | 'mentions'

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'posts', label: 'My posts' },
  { id: 'mentions', label: 'Mentions' },
]

function getInitials(name?: string | null): string {
  if (!name) return 'U'
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function formatNotificationTime(dateString: string): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return ''
  const now = new Date()
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diffSec < 60) return 'now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours}h`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d`
  const diffWeeks = Math.floor(diffDays / 7)
  if (diffWeeks < 5) return `${diffWeeks}w`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// QA remediation (getNotificationDetails): notification status updates and navigation.
function getNotificationDetails(notif: NotificationData) {
  const data = notif.data || {}
  let actorName = notif.actor?.name || data.actorName || ''
  const actorImage = (notif.actor?.image || data.actorImage || (data.type === 'post_collaboration_invite' ? null : notif.user?.image) || null) as string | null
  let message = notif.message || ''
  let subtext: string | null = null
  let link = notif.link || data.link || ''

  switch (notif.type) {
    case 'NEW_REACTION':
      actorName = actorName || 'Someone'
      message = data.postPreview ? `reacted to your post: "${data.postPreview}"` : 'reacted to your post.'
      subtext = data.reactionsCount ? `${data.reactionsCount} reactions` : null
      link = link || (data.postId ? `/feed/${data.postId}` : '/feed')
      break

    case 'NEW_COMMENT':
      actorName = actorName || 'Someone'
      message = data.commentText
        ? `commented on your post: "${data.commentText}"`
        : 'commented on your post.'
      subtext = data.commentsCount ? `${data.commentsCount} comments` : null
      link = link || (data.postId ? `/feed/${data.postId}` : '/feed')
      break

    case 'CONNECTION_REQUEST':
      actorName = actorName || 'Someone'
      message = 'sent you a connection request.'
      subtext = data.headline || null
      link = link || '/network'
      break

    case 'CONNECTION_ACCEPTED':
      actorName = actorName || 'Someone'
      message = 'accepted your connection request.'
      subtext = data.headline || null
      link = link || (data.actorId ? `/profile?userId=${data.actorId}` : '/network')
      break

    case 'JOB_INVITE':
      actorName = data.companyName || actorName || 'Job Opportunity'
      message = data.message || data.title || 'You received a new job invitation.'
      subtext = data.location || null
      link = link || (data.jobId ? `/jobs/${data.jobId}` : '/jobs')
      break

    case 'APPLICATION_ACCEPTED':
      actorName = actorName || 'Application Update'
      message = data.message || 'Congratulations! Your job application was accepted.'
      link = link || '/applications'
      break

    case 'APPLICATION_SHORTLISTED':
      actorName = actorName || 'Application Update'
      message = data.message || 'Your application has been shortlisted.'
      link = link || '/applications'
      break

    case 'APPLICATION_REJECTED':
    case 'APPLICATION_REVIEWED':
      actorName = actorName || 'Application Update'
      message = data.message || 'Your job application has been reviewed.'
      link = link || '/applications'
      break

    case 'NEW_MESSAGE':
      actorName = actorName || 'New Message'
      message = data.content || data.messagePreview || 'sent you a new message.'
      link = link || (data.conversationId ? `/messaging?conversationId=${data.conversationId}` : '/messaging')
      break

    case 'COURSE_STARTED':
    case 'COURSE_COMPLETED':
      actorName = actorName || 'Course Update'
      message = data.message || data.title || 'Your learning course was updated.'
      link = link || '/learning'
      break

    default:
      actorName = actorName || notif.actor?.name || ''
      message = message || data.message || data.title || 'sent an update.'
      link = link || '/feed'
  }

  return { actorName, actorImage, message, subtext, link }
}

function getNotificationBadgeIcon(type: NotificationType) {
  const iconClass = 'h-3.5 w-3.5'
  switch (type) {
    case 'NEW_REACTION':
      return <Heart className={`${iconClass} text-red-500 fill-red-500`} />
    case 'NEW_COMMENT':
      return <MessageSquare className={`${iconClass} text-blue-500`} />
    case 'CONNECTION_REQUEST':
    case 'CONNECTION_ACCEPTED':
      return <UserPlus className={`${iconClass} text-emerald-600`} />
    case 'JOB_INVITE':
    case 'APPLICATION_REVIEWED':
    case 'APPLICATION_SHORTLISTED':
    case 'APPLICATION_ACCEPTED':
    case 'APPLICATION_REJECTED':
      return <Briefcase className={`${iconClass} text-purple-600`} />
    case 'NEW_MESSAGE':
      return <MessageSquare className={`${iconClass} text-[#0A66C2]`} />
    case 'COURSE_STARTED':
    case 'COURSE_COMPLETED':
      return <BookOpen className={`${iconClass} text-amber-500`} />
    default:
      return <Bell className={`${iconClass} text-slate-500`} />
  }
}

// QA remediation (NotificationsPage): notification status updates and navigation.
export default function NotificationsPage() {
  const { data: session } = useSession()

  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [notifications, setNotifications] = useState<NotificationData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  // Profile data for Left Sidebar
  const [profile, setProfile] = useState<UserProfileData | null>(null)

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = () => setOpenMenuId(null)
    window.addEventListener('click', handleOutsideClick)
    return () => window.removeEventListener('click', handleOutsideClick)
  }, [])

  // 1. Fetch current user profile
  useEffect(() => {
    const fetchProfile = async () => {
      if (!session?.user?.id) return
      try {
        const res = await fetch('/api/profile')
        const data = await res.json()
        if (res.ok && data?.profile) {
          setProfile({
            ...data.profile,
            bannerUrl: data.profile.bannerKey || null,
            name: data.user?.name || session.user.name,
            image: data.user?.image || data.profile?.photoUrl || session.user.image,
          })
        } else {
          setProfile({
            name: session.user.name,
            image: session.user.image,
          })
        }
      } catch (err) {
        console.error('Error fetching profile for notification page:', err)
      }
    }
    void fetchProfile()
  }, [session?.user?.id, session?.user?.name, session?.user?.image])

  // 2. Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!session?.user?.id) return

    try {
      setLoading(true)
      setError(null)

      const res = await fetch('/api/notifications?limit=50')
      if (!res.ok) throw new Error('Failed to fetch notifications')

      const data: NotificationsResponse = await res.json()
      setNotifications(data.notifications || [])
      setUnreadCount(data.unreadCount || 0)
    } catch (err) {
      console.error('Error fetching notifications:', err)
      setError(err instanceof Error ? err.message : 'Failed to load notifications')
    } finally {
      setLoading(false)
    }
  }, [session?.user?.id])

  useEffect(() => {
    void fetchNotifications()
  }, [fetchNotifications])

  // 3. Mark single notification as read
  // QA remediation (handleMarkRead): notification status updates and navigation.
  const handleMarkRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true }), keepalive: true,
      })

      if (res.ok) {
        window.dispatchEvent(new Event('notifications:changed'))
        setNotifications((prev) =>
          prev.map((notif) => (notif.id === id ? { ...notif, read: true } : notif))
        )
        setUnreadCount((prev) => Math.max(0, prev - 1))
      }
    } catch (err) {
      console.error('Error marking notification as read:', err)
    } finally {
      setOpenMenuId(null)
    }
  }

  // 4. Mark single notification as unread
  // QA remediation (handleMarkUnread): notification status updates and navigation.
  const handleMarkUnread = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: false }),
      })

      if (res.ok) {
        window.dispatchEvent(new Event('notifications:changed'))
        setNotifications((prev) =>
          prev.map((notif) => (notif.id === id ? { ...notif, read: false } : notif))
        )
        setUnreadCount((prev) => prev + 1)
      }
    } catch (err) {
      console.error('Error marking notification as unread:', err)
    } finally {
      setOpenMenuId(null)
    }
  }

  // 5. Delete notification
  // QA remediation (handleDelete): notification status updates and navigation.
  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        window.dispatchEvent(new Event('notifications:changed'))
        setNotifications((prev) => prev.filter((notif) => notif.id !== id))
        const notif = notifications.find((n) => n.id === id)
        if (notif && !notif.read) {
          setUnreadCount((prev) => Math.max(0, prev - 1))
        }
      }
    } catch (err) {
      console.error('Error deleting notification:', err)
    } finally {
      setOpenMenuId(null)
    }
  }

  // 6. Mark all as read
  // QA remediation (handleMarkAllRead): notification status updates and navigation.
  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'read-all' }),
      })

      if (res.ok) {
        window.dispatchEvent(new Event('notifications:changed'))
        setNotifications((prev) => prev.map((notif) => ({ ...notif, read: true })))
        setUnreadCount(0)
      }
    } catch (err) {
      console.error('Error marking all as read:', err)
    }
  }

  // 7. Filter logic across the 4 tabs: All, Jobs, My Posts, Mentions
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      if (activeTab === 'all') return true

      const typeStr = String(notification.type)
      const data = notification.data || {}

      if (activeTab === 'jobs') {
        return (
          typeStr.startsWith('JOB') ||
          typeStr.startsWith('APPLICATION') ||
          Boolean(data.jobId || data.applicationId)
        )
      }

      if (activeTab === 'posts') {
        return (
          typeStr === 'NEW_REACTION' ||
          typeStr === 'NEW_COMMENT' ||
          typeStr.includes('POST') ||
          Boolean(data.postId || data.postPreview || data.commentText)
        )
      }

      if (activeTab === 'mentions') {
        return (
          typeStr === 'MENTION' ||
          data.type === 'mention' ||
          Boolean(data.isMention) ||
          Boolean(data.mentionId) ||
          (typeof notification.message === 'string' && notification.message.includes('@')) ||
          (typeof data.commentText === 'string' && data.commentText.includes('@'))
        )
      }

      return true
    })
  }, [notifications, activeTab])

  const currentExperience = profile?.experiences?.[0]
  const profileCompany = currentExperience?.company || profile?.company

  if (!session) {
    return (
      <div className="min-h-screen bg-[#F3F2EF]">
        <Header />
        <main className="mx-auto max-w-[1128px] px-4 py-12 text-center">
          <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-10 shadow-xs">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#0A66C2]">
              <Bell className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Sign in to view notifications</h2>
            <p className="mt-1 text-xs text-slate-500">
              Stay updated on your connections, messages, jobs, and post activity.
            </p>
            <Link
              href="/auth/signin"
              className="mt-5 inline-block rounded-full bg-[#0A66C2] px-6 py-2 text-xs font-semibold text-white hover:bg-[#004182] transition"
            >
              Sign In
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F3F2EF]">
      <Header />

      <div className="mx-auto max-w-[1024px] px-3 py-5 sm:px-4 sm:py-6 lg:px-0">
        <div className="grid grid-cols-1 lg:grid-cols-[196px_minmax(0,498px)_minmax(0,1fr)] gap-5 items-start">
          {/* ============================================================== */}
          {/* 1. LEFT SIDEBAR – USER PROFILE & MANAGE NOTIFICATIONS          */}
          {/* ============================================================== */}
          <div className="space-y-2.5">
            {/* User Profile Card */}
            <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
              {/* Cover Banner */}
              <div className="relative h-16 w-full overflow-hidden bg-gradient-to-r from-[#0A66C2] via-[#004182] to-[#0f172a]">
                {profile?.bannerUrl ? (
                  <Image
                    src={profile.bannerUrl}
                    alt="Profile cover banner"
                    fill
                    className="object-cover"
                  />
                ) : null}
              </div>

              {/* Profile Details */}
              <div className="px-4 pb-2.5">
                {/* Avatar overlapping banner */}
                <div className="-mt-9 mb-2.5">
                  <Link
                    href="/profile"
                    className="relative block h-16 w-16 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-xs ring-1 ring-slate-200"
                  >
                    {profile?.image || session?.user?.image ? (
                      <Image
                        src={profile?.image || session?.user?.image || ''}
                        alt={profile?.name || session?.user?.name || 'Profile'}
                        width={64}
                        height={64}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-200 text-base font-bold text-slate-700">
                        {getInitials(profile?.name || session?.user?.name)}
                      </div>
                    )}
                  </Link>
                </div>

                <div className="mt-2 flex items-center gap-1.5">
                  <Link
                    href="/profile"
                    className="truncate text-sm font-semibold text-slate-900 hover:text-[#0A66C2] hover:underline"
                  >
                    {profile?.name || session?.user?.name || 'MXLinkin Member'}
                  </Link>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-slate-400" />
                </div>

                <p className="mt-0.5 text-xs leading-snug text-slate-600 line-clamp-2">
                  {currentExperience
                    ? `${currentExperience.title}${currentExperience.company ? ` at ${currentExperience.company}` : ''}`
                    : profile?.currentPosition
                    ? `${profile.currentPosition}${profile.company ? ` at ${profile.company}` : ''}`
                    : profile?.headline || 'MXLinkin member'}
                </p>

                <p className="mt-1 text-[11px] text-slate-400">
                  {profile?.location || 'Location not specified'}
                </p>
              </div>

              {/* Current Company */}
              <div className="border-t border-[#E5E7EB] px-3.5 py-2.5">
                {profileCompany ? (
                  <div className="flex items-center gap-2">
                    {profile?.companyLogo ? (
                      <Image
                        src={profile.companyLogo}
                        alt={profileCompany}
                        width={24}
                        height={24}
                        className="h-6 w-6 shrink-0 rounded border border-slate-200 bg-white object-contain"
                      />
                    ) : (
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-100 text-xs font-bold text-slate-700">
                        {profileCompany.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="truncate text-xs font-medium text-slate-700">
                      {profileCompany}
                    </span>
                  </div>
                ) : (
                  <Link
                    href="/profile"
                    className="flex items-center gap-1.5 text-xs text-slate-400 transition-colors hover:text-[#0A66C2]"
                  >
                    <Briefcase className="h-3.5 w-3.5" />
                    <span>Add current company</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Manage Notifications Link Card */}
            <Link
              href="/settings/privacy#notifications"
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
            >
              <span className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-[#0A66C2] transition">
                Manage notifications
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#0A66C2] transition" />
            </Link>
          </div>

          {/* ============================================================== */}
          {/* 2. CENTER SECTION – NOTIFICATION FILTERS & LIST                */}
          {/* ============================================================== */}
          <main className="min-w-0 space-y-2">
            {/* Filter Pills Card */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                {/* 4 Filters: All, Jobs, My posts, Mentions */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {FILTER_TABS.map((tab) => {
                    const isActive = activeTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`whitespace-nowrap rounded-full px-3.5 py-1 text-xs sm:text-sm font-semibold transition border ${
                          isActive
                            ? 'bg-[#057642] text-white border-[#057642] shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 hover:border-slate-400'
                        }`}
                      >
                        <span>{tab.label}</span>
                        {tab.id === 'all' && unreadCount > 0 && (
                          <span
                            className={`ml-1.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                              isActive ? 'bg-white text-[#0A66C2]' : 'bg-[#0A66C2] text-white'
                            }`}
                          >
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* Mark all as read action */}
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:text-[#004182] hover:underline shrink-0"
                    title="Mark all notifications as read"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
                <p>{error}</p>
              </div>
            )}

            {/* Notification Items List Container */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-2xs divide-y divide-slate-100 overflow-visible">
              {loading ? (
                <div className="p-12 text-center">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0A66C2] mb-2" />
                  <p className="text-xs text-slate-500">Loading notifications...</p>
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Bell className="h-7 w-7" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">
                    {activeTab === 'jobs'
                      ? 'No job notifications'
                      : activeTab === 'posts'
                      ? 'No post notifications'
                      : activeTab === 'mentions'
                      ? 'No mentions yet'
                      : 'No notifications'}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto">
                    {activeTab === 'jobs'
                      ? 'Notifications about job applications, invitations, and alerts will appear here.'
                      : activeTab === 'posts'
                      ? 'Reactions and comments on your published posts will appear here.'
                      : activeTab === 'mentions'
                      ? 'When someone mentions you in a post or comment, you will see it here.'
                      : 'You are all caught up! Check back later for updates.'}
                  </p>
                </div>
              ) : (
                filteredNotifications.map((notification) => {
                  const details = getNotificationDetails(notification)
                  const isMenuOpen = openMenuId === notification.id

                  return (
                    <div
                      key={notification.id}
                      className={`group relative flex items-start gap-3 p-3.5 sm:p-4 transition-colors ${
                        !notification.read
                          ? 'bg-[#D8EAFB] hover:bg-[#CFE4F8]'
                          : 'bg-white hover:bg-slate-50/80'
                      }`}
                    >
                      {/* Left: Sender Profile Image or Category Logo */}
                      <div className="relative h-12 w-12 shrink-0">
                        {details.actorImage ? (
                          <div className="relative h-full w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                            <Image
                              src={details.actorImage}
                              alt={details.actorName || 'Sender'}
                              fill
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#0A66C2]/15 to-slate-200 text-xs font-bold text-slate-700 border border-slate-200">
                            {details.actorName ? (
                              getInitials(details.actorName)
                            ) : (
                              <Bell className="h-5 w-5 text-slate-500" />
                            )}
                          </div>
                        )}

                        {/* Category icon badge */}
                        <div className="absolute -bottom-1 -right-1 rounded-full bg-white p-0.5 shadow-2xs border border-slate-100">
                          {getNotificationBadgeIcon(notification.type)}
                        </div>
                      </div>

                      {/* Middle: Text Description & Link */}
                      <div className="min-w-0 flex-1 pr-1">
                        <Link
                          href={details.link || '#'}
                          onClick={() => {
                            if (!notification.read) {
                              void handleMarkRead(notification.id)
                            }
                          }}
                          className="block text-xs sm:text-sm text-slate-900 leading-snug hover:text-[#0A66C2] transition"
                        >
                          {details.actorName && (
                            <strong className="font-semibold text-slate-900 mr-1">
                              {details.actorName}
                            </strong>
                          )}
                          <span className={notification.read ? 'text-slate-700' : 'text-slate-900 font-medium'}>
                            {details.message}
                          </span>
                        </Link>

                        {/* QA: respond to collaboration invitations directly from notifications. */}
                        {notification.data?.type === 'post_collaboration_invite' && notification.data.postId && session.user?.id && <CollaborationNotificationActions postId={notification.data.postId} userId={session.user.id} onHandled={()=>void handleMarkRead(notification.id)}/>}
                        {/* Subtext info */}
                        {details.subtext && (
                          <p className="mt-1 text-[11px] text-slate-500 flex items-center gap-1">
                            <Sparkles className="h-3 w-3 text-amber-500 shrink-0" />
                            <span className="truncate">{details.subtext}</span>
                          </p>
                        )}
                      </div>

                      {/* Right: Timestamp & Action Menu */}
                      <div className="flex flex-col items-end gap-1.5 shrink-0 self-start pt-0.5">
                        <span className="text-[11px] text-slate-400">
                          {formatNotificationTime(notification.createdAt)}
                        </span>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setOpenMenuId(isMenuOpen ? null : notification.id)
                            }}
                            className="rounded-full p-1 text-slate-400 opacity-60 group-hover:opacity-100 hover:bg-slate-200 hover:text-slate-700 transition"
                            title="Notification options"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {/* Dropdown Menu */}
                          {isMenuOpen && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-7 z-20 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
                            >
                              {notification.read ? (
                                <button
                                  type="button"
                                  onClick={() => handleMarkUnread(notification.id)}
                                  className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                                >
                                  <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                                  <span>Mark as unread</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleMarkRead(notification.id)}
                                  className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                                >
                                  <Eye className="h-3.5 w-3.5 text-slate-400" />
                                  <span>Mark as read</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleDelete(notification.id)}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>

                      </div>
                      {/* Unread blue dot indicator */}
                      {!notification.read && (
                        <span className="absolute left-2 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-[#0A66C2]" />
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </main>

          {/* ============================================================== */}
          {/* 3. RIGHT SIDEBAR – EXISTING FOOTER COMPONENT                   */}
          {/* ============================================================== */}
          <aside className="hidden lg:block sticky top-20">
            <Footer variant="sidebar" />
          </aside>
        </div>
      </div>
    </div>
  )
}
