'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Bell,
  Heart,
  MessageSquare,
  UserPlus,
  Briefcase,
  BookOpen,
  MoreHorizontal,
  Eye,
  EyeOff,
  Trash2,
  Sparkles,
} from 'lucide-react'

export interface NotificationCardData {
  id: string
  type: string
  title?: string
  message?: string
  read: boolean
  createdAt: string
  actor?: {
    id?: string
    name?: string
    image?: string | null
  }
  user?: {
    id?: string
    name?: string | null
    image?: string | null
  }
  data?: any
  link?: string
  subtext?: string | null
}

interface NotificationCardProps {
  notification: NotificationCardData
  onMarkRead?: (id: string) => void
  onMarkUnread?: (id: string) => void
  onDelete?: (id: string) => void
  onCloseDropdown?: () => void
}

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

function getNotificationBadgeIcon(type: string) {
  const iconClass = 'h-3 w-3'
  switch (type) {
    case 'NEW_REACTION':
    case 'LIKE':
      return <Heart className={`${iconClass} text-red-500 fill-red-500`} />
    case 'NEW_COMMENT':
    case 'COMMENT':
      return <MessageSquare className={`${iconClass} text-blue-500`} />
    case 'CONNECTION_REQUEST':
    case 'CONNECTION_ACCEPTED':
    case 'CONNECTION':
      return <UserPlus className={`${iconClass} text-emerald-600`} />
    case 'JOB_INVITE':
    case 'APPLICATION_REVIEWED':
    case 'APPLICATION_SHORTLISTED':
    case 'APPLICATION_ACCEPTED':
    case 'APPLICATION_REJECTED':
      return <Briefcase className={`${iconClass} text-purple-600`} />
    case 'NEW_MESSAGE':
    case 'MESSAGE':
      return <MessageSquare className={`${iconClass} text-[#0A66C2]`} />
    case 'COURSE_STARTED':
    case 'COURSE_COMPLETED':
      return <BookOpen className={`${iconClass} text-amber-500`} />
    default:
      return <Bell className={`${iconClass} text-slate-500`} />
  }
}

// QA remediation (getCardDetails): notification action menu and post navigation.
function getCardDetails(notif: NotificationCardData) {
  const data = notif.data || {}
  let actorName = notif.actor?.name || data.actorName || notif.user?.name || ''
  const actorImage =
    notif.actor?.image || data.actorImage || notif.user?.image || null
  let message = notif.message || ''
  let subtext = notif.subtext || null
  let link = notif.link || data.link || ''

  switch (notif.type) {
    case 'NEW_REACTION':
    case 'LIKE':
      actorName = actorName || 'Someone'
      message =
        message ||
        (data.postPreview
          ? `reacted to your post: "${data.postPreview}"`
          : 'reacted to your post.')
      subtext =
        subtext ||
        (data.reactionsCount ? `${data.reactionsCount} reactions` : null)
      link = link || (data.postId ? `/feed/${data.postId}` : '/feed')
      break

    case 'NEW_COMMENT':
    case 'COMMENT':
      actorName = actorName || 'Someone'
      message =
        message ||
        (data.commentText
          ? `commented on your post: "${data.commentText}"`
          : 'commented on your post.')
      subtext =
        subtext ||
        (data.commentsCount ? `${data.commentsCount} comments` : null)
      link = link || (data.postId ? `/posts/${data.postId}` : '/feed')
      break

    case 'CONNECTION_REQUEST':
      actorName = actorName || 'Someone'
      message = message || 'sent you a connection request.'
      subtext = subtext || data.headline || null
      link = link || '/network'
      break

    case 'CONNECTION_ACCEPTED':
    case 'CONNECTION':
      actorName = actorName || 'Someone'
      message = message || 'accepted your connection request.'
      subtext = subtext || data.headline || null
      link = link || (data.actorId ? `/profile?userId=${data.actorId}` : '/network')
      break

    case 'JOB_INVITE':
      actorName = data.companyName || actorName || 'Job Opportunity'
      message = message || data.message || data.title || 'You received a new job invitation.'
      subtext = subtext || data.location || null
      link = link || (data.jobId ? `/jobs/${data.jobId}` : '/jobs')
      break

    case 'APPLICATION_ACCEPTED':
      actorName = actorName || 'Application Update'
      message = message || data.message || 'Congratulations! Your job application was accepted.'
      link = link || '/applications'
      break

    case 'APPLICATION_SHORTLISTED':
      actorName = actorName || 'Application Update'
      message = message || data.message || 'Your application has been shortlisted.'
      link = link || '/applications'
      break

    case 'APPLICATION_REJECTED':
    case 'APPLICATION_REVIEWED':
      actorName = actorName || 'Application Update'
      message = message || data.message || 'Your job application has been reviewed.'
      link = link || '/applications'
      break

    case 'NEW_MESSAGE':
    case 'MESSAGE':
      actorName = actorName || 'New Message'
      message = message || data.content || data.messagePreview || 'sent you a new message.'
      link = link || (data.conversationId ? `/messaging?conversationId=${data.conversationId}` : '/messaging')
      break

    case 'COURSE_STARTED':
    case 'COURSE_COMPLETED':
      actorName = actorName || 'Course Update'
      message = message || data.message || data.title || 'Your learning course was updated.'
      link = link || '/learning'
      break

    default:
      actorName = actorName || notif.title || ''
      message = message || data.message || data.title || 'sent an update.'
      link = link || '/feed'
  }

  return { actorName, actorImage, message, subtext, link }
}

export function NotificationCard({
  notification,
  onMarkRead,
  onMarkUnread,
  onDelete,
  onCloseDropdown,
}: NotificationCardProps) {
  const [showMenu, setShowMenu] = useState(false)
  const [imgError, setImgError] = useState(false)

  const details = getCardDetails(notification)
  const isRead = notification.read

  const handleToggleRead = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowMenu(false)
    if (isRead) {
      onMarkUnread?.(notification.id)
    } else {
      onMarkRead?.(notification.id)
    }
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowMenu(false)
    onDelete?.(notification.id)
  }

  const handleClickCard = () => {
    if (!isRead) {
      onMarkRead?.(notification.id)
    }
    onCloseDropdown?.()
  }

  return (
    <div
      className={`group relative flex items-start gap-3 p-3 transition-colors ${!isRead
        ? 'bg-[#EDF3F8]/50 hover:bg-[#EDF3F8]/80'
        : 'bg-white hover:bg-slate-50'
        }`}
    >
      {/* Clickable link overlay covering the card */}
      <Link
        href={details.link || '#'}
        onClick={handleClickCard}
        className="absolute inset-0 z-0"
        aria-label={details.message}
      />

      {/* Avatar / Category Badge */}
      <div className="relative h-10 w-10 shrink-0 z-10 pointer-events-none">
        {details.actorImage && !imgError ? (
          <div className="relative h-full w-full overflow-hidden rounded-full border border-slate-200 bg-slate-100">
            <Image
              unoptimized
              src={details.actorImage}
              alt={details.actorName || 'Sender'}
              fill
              className="object-cover"
              onError={() => setImgError(true)}
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 border border-slate-200">
            {details.actorName ? (
              getInitials(details.actorName)
            ) : (
              <Bell className="h-4 w-4 text-slate-500" />
            )}
          </div>
        )}

        {/* Category icon badge */}
        <div className="absolute -bottom-1 -right-1 rounded-full bg-white p-0.5 shadow-2xs border border-slate-100">
          {getNotificationBadgeIcon(notification.type)}
        </div>
      </div>

      {/* Notification Content */}
      <div className="min-w-0 flex-1 z-10 pointer-events-none pr-1">
        <p className="text-xs text-slate-800 leading-snug line-clamp-3">
          {details.actorName && (
            <strong className="font-semibold text-slate-900 mr-1">
              {details.actorName}
            </strong>
          )}
          <span className={isRead ? 'text-slate-600' : 'text-slate-900 font-medium'}>
            {details.message}
          </span>
        </p>

        {details.subtext && (
          <p className="mt-0.5 text-[11px] text-slate-500 flex items-center gap-1">
            <Sparkles className="h-2.5 w-2.5 text-amber-500 shrink-0" />
            <span className="truncate">{details.subtext}</span>
          </p>
        )}
      </div>

      {/* Right: Timestamp, Unread Indicator & Menu */}
      <div className="relative z-20 flex flex-col items-end gap-1.5 shrink-0 self-start pt-0.5">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-slate-400 font-normal">
            {formatNotificationTime(notification.createdAt)}
          </span>
          {!isRead && (
            <span className="h-2 w-2 rounded-full bg-[#0A66C2] shrink-0" />
          )}
        </div>

        {/* Three dots options */}
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setShowMenu(!showMenu)
            }}
            className="rounded-full p-1 text-slate-400 opacity-60 group-hover:opacity-100 hover:bg-slate-200 hover:text-slate-700 transition"
            title="Notification options"
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>

          {showMenu && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-6 z-30 w-36 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
            >
              <button
                type="button"
                onClick={handleToggleRead}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {isRead ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                    <span>Mark as unread</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 text-slate-400" />
                    <span>Mark as read</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 transition-colors"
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
}
