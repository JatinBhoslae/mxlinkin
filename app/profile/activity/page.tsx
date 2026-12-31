
'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

export const dynamic = 'force-dynamic'

import Image from 'next/image'
import { useState, useEffect, useMemo } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { PostCard } from '@/components/PostCard'
import { PeopleYouMayKnow } from '@/components/PeopleYouMayKnow'
import {
  Activity,
  ThumbsUp,
  MessageCircle,
  Share2,
  Eye,
  Calendar,
  FileText,
  Users,
  Repeat2,
  Pencil,
  Newspaper,
  Globe,
} from 'lucide-react'
import Link from 'next/link'

interface ActivityItem {
  id: string
  type: 'post' | 'comment' | 'like' | 'share' | 'article' | 'connection'
  action: string
  content?: string
  target?: {
    title: string
    url: string
  }
  timestamp: string
  engagement: {
    views?: number
    likes?: number
    comments?: number
    shares?: number
  }
  postData?: any
}

interface SidebarProfile {
  user: {
    id: string
    name: string | null
    image: string | null
  }
  profile: {
    headline: string | null
    location: string | null
    bannerKey?: string | null
  } | null
  skills: { id: string; name: string }[]
  followersCount?: number
}

export default function ProfileActivityPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [sidebarProfile, setSidebarProfile] = useState<SidebarProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'posts' | 'comments' | 'videos' | 'images' | 'reactions'>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchActivities()
    fetchSidebarProfile()
  }, [])

  const rightSidebar = (
    <aside className="hidden lg:block space-y-3">
      <div className="sticky top-20 space-y-3">
        <PeopleYouMayKnow limit={2} />
        <Footer variant="sidebar" />
      </div>
    </aside>
  )

  const fetchSidebarProfile = async () => {
    try {
      const response = await fetch('/api/profile')
      if (response.ok) {
        const data = await response.json()
        if (data?.profile) {
          setSidebarProfile({
            user: {
              id: data.user?.id || '',
              name: data.user?.name || null,
              image: data.user?.image || null,
            },
            profile: {
              headline: data.profile.headline || null,
              location: data.profile.location || null,
              bannerKey: data.profile.bannerKey || null,
            },
            skills: (data.profile.skills || []).map(
              (s: { id: string; name: string }) => ({
                id: s.id,
                name: s.name,
              })
            ),
            followersCount: data.followersCount ?? 0,
          })
        }
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error)
    }
  }

  const fetchActivities = async () => {
    try {
      setLoading(true)

      const response = await fetch('/api/activity-feed?tab=personal&page=1')

      if (response.ok) {
        const json = await response.json()
        const feedData = json.data || []

        if (Array.isArray(feedData) && feedData.length > 0) {
          const mapped: ActivityItem[] = feedData.map((item: {
            id: string
            type: string
            content?: string
            timestamp?: string
            relatedCount?: number
            actor?: { id?: string; name?: string | null; image?: string | null }
            target?: { id?: string; title?: string; content?: string }
            post?: any
          }) => {
            const isPost = item.type === 'POST_CREATED'
            const isComment = item.type === 'COMMENT_CREATED'
            const isLike = item.type === 'POST_LIKED'
            const isConn = item.type === 'CONNECTION_ACCEPTED'
            const isArticle = item.type === 'ARTICLE_PUBLISHED'

            let actType: ActivityItem['type'] = 'post'
            let actionText = 'Published an update'

            if (isPost) {
              actType = 'post'
              actionText = 'Published a post'
            } else if (isComment) {
              actType = 'comment'
              actionText = 'Commented on a post'
            } else if (isLike) {
              actType = 'like'
              actionText = 'Liked a post'
            } else if (isConn) {
              actType = 'connection'
              actionText = `Connected with ${item.actor?.name || 'a member'}`
            } else if (isArticle) {
              actType = 'article'
              actionText = 'Published an article'
            }

            const targetUrl = item.target?.id
              ? `/feed/${item.target.id}`
              : undefined

            const targetTitle =
              item.target?.title ||
              (item.target?.content
                ? item.target.content.slice(0, 60) + '...'
                : undefined)

            return {
              id: item.id,
              type: actType,
              action: actionText,
              content: item.target?.content || item.content,
              target: targetUrl
                ? { title: targetTitle || 'View post', url: targetUrl }
                : undefined,
              timestamp: item.timestamp || new Date().toISOString(),
              engagement: {
                likes: item.relatedCount || 0,
                comments: 0,
              },
              postData: item.post || null,
            }
          })

          setActivities(mapped)
          return
        }
      }

      setActivities([])
    } catch (error) {
      console.error('Failed to fetch activities:', error)
      setActivities([])
    } finally {
      setLoading(false)
    }
  }

  const counts = useMemo(() => ({
    all: activities.length,
    posts: activities.filter(a => ['post', 'article'].includes(a.type)).length,
    comments: activities.filter(a => a.type === 'comment').length,
    videos: activities.filter(a => a.type === 'post' && Boolean(a.postData?.video)).length,
    images: activities.filter(a => a.type === 'post' && Boolean(a.postData?.images?.length)).length,
    reactions: activities.filter(a => a.type === 'like').length,
  }), [activities])

  const filteredActivities = useMemo(() => {
    return activities.filter(activity => {
      if (filter === 'all') return true
      if (filter === 'posts') return ['post', 'article'].includes(activity.type)
      if (filter === 'reactions') return activity.type === 'like'
      if (filter === 'comments') return activity.type === 'comment'
      return true
    }).filter(activity => {
      if (!search.trim()) return true

      const q = search.toLowerCase()

      return (
        activity.action.toLowerCase().includes(q) ||
        activity.content?.toLowerCase().includes(q) ||
        activity.target?.title.toLowerCase().includes(q)
      )
    })
  }, [activities, filter, search])

  const filters = [
    { key: 'all' as const, label: 'All activity' },
    { key: 'posts' as const, label: 'Posts' },
    { key: 'comments' as const, label: 'Comments' },
    { key: 'videos' as const, label: 'Videos' },
    { key: 'images' as const, label: 'Images' },
    { key: 'reactions' as const, label: 'Reactions' },
  ]

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'post':
        return <Pencil className="w-4 h-4" />
      case 'article':
        return <Newspaper className="w-4 h-4" />
      case 'like':
        return <ThumbsUp className="w-4 h-4" />
      case 'comment':
        return <MessageCircle className="w-4 h-4" />
      case 'share':
        return <Repeat2 className="w-4 h-4" />
      case 'connection':
        return <Users className="w-4 h-4" />
      default:
        return <Activity className="w-4 h-4" />
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'post': return 'Post'
      case 'article': return 'Article'
      case 'like': return 'Reaction'
      case 'comment': return 'Comment'
      case 'share': return 'Repost'
      case 'connection': return 'Connection'
      default: return 'Activity'
    }
  }

  const getTimeAgo = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays}d ago`

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatCount = (n: number) => n.toLocaleString('en-US')

  const displayName = sidebarProfile?.user?.name || 'User'

  const initials = displayName
    .split(' ')
    .map(part => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const sidebar = (
    <aside className="hidden lg:block space-y-3">

      {/* Profile card */}
      <div className="bg-white rounded-lg border border-[#e0e0e0] overflow-hidden">

        {/* Banner */}
        <div className="h-20 relative overflow-hidden z-0 bg-[linear-gradient(135deg,#0a66c2_0%,#0f172a_100%)]">
          {sidebarProfile?.profile?.bannerKey && (
            <Image
              src={sidebarProfile.profile.bannerKey}
              alt="Profile cover banner"
              fill
              sizes="100vw"
              priority
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </div>

        {/* Avatar + Profile Details */}
        <div className="relative z-10 px-4 pb-3 -mt-8 flex flex-col items-center text-center">

          <div className="relative z-20 w-20 h-20 shrink-0 rounded-full border-4 border-white bg-gradient-to-br from-[#0a66c2] to-[#0f172a] overflow-hidden flex items-center justify-center text-xl font-bold text-white shadow-sm">
            {sidebarProfile?.user?.image ? (
              <Image
                src={sidebarProfile.user.image}
                alt={displayName}
                width={80}
                height={80}
                priority
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <Link href="/profile" className="mt-2 hover:underline">
            <h2 className="text-base font-semibold text-[#000000e6] leading-snug">
              {displayName}
            </h2>
          </Link>

          <p className="mt-0.5 text-xs text-[#00000099] leading-snug">
            {sidebarProfile?.profile?.headline || 'Add your headline'}
          </p>

          {sidebarProfile?.profile?.location && (
            <p className="mt-1 text-xs text-[#00000099]">
              {sidebarProfile.profile.location}
            </p>
          )}

          <Link
            href="/profile"
            className="mt-3 w-full text-center text-sm font-semibold text-[#0a66c2] border border-[#0a66c2] rounded-full py-1.5 hover:bg-[#0a66c21a] transition"
          >
            View profile
          </Link>
        </div>

        {/* Followers count */}
        <div className="border-t border-[#E5E7EB] px-4 py-2">
          <Link
            href="/network?tab=followers"
            className="group flex items-center justify-between text-xs transition hover:bg-slate-50 rounded-lg -mx-1 px-1 py-1"
          >
            <span className="font-medium text-slate-600 group-hover:text-slate-900">
              Followers
            </span>
            <span className="font-semibold text-[#0A66C2] text-sm">
              {(sidebarProfile?.followersCount ?? 0).toLocaleString()}
            </span>
          </Link>
        </div>
      </div>

      {/* Top skills card */}
      {sidebarProfile?.skills && sidebarProfile.skills.length > 0 && (
        <div className="bg-white rounded-lg border border-[#e0e0e0] p-4">
          <h3 className="text-sm font-semibold text-[#000000e6] mb-2">
            Top skills
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {sidebarProfile.skills.slice(0, 6).map(skill => (
              <span
                key={skill.id}
                className="text-xs font-medium text-[#000000cc] bg-[#eef3f8] border border-[#dce6f1] rounded-full px-2.5 py-1"
              >
                {skill.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Quick links card */}
      <div className="bg-white rounded-lg border border-[#e0e0e0] p-4">
        <h3 className="text-sm font-semibold text-[#000000e6] mb-2">
          Your pages
        </h3>

        <div className="space-y-1">
          <Link
            href="/profile"
            className="flex items-center gap-2 text-sm text-[#00000099] hover:text-[#0a66c2] hover:underline rounded px-1 py-1 transition"
          >
            <Users className="w-4 h-4" /> Profile
          </Link>

          <Link
            href="/profile/saved"
            className="flex items-center gap-2 text-sm text-[#00000099] hover:text-[#0a66c2] hover:underline rounded px-1 py-1 transition"
          >
            <FileText className="w-4 h-4" /> Saved posts
          </Link>

          <Link
            href="/profile/analytics"
            className="flex items-center gap-2 text-sm text-[#00000099] hover:text-[#0a66c2] hover:underline rounded px-1 py-1 transition"
          >
            <Eye className="w-4 h-4" /> Analytics
          </Link>
        </div>
      </div>
    </aside>
  )

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col bg-[#f4f2ee]">
        <Header />

        <main className="platform-shell flex-1 py-4 sm:py-6">
          <div className="mx-auto max-w-[1128px] px-3 sm:px-4 lg:px-5 grid grid-cols-1 gap-4 lg:grid-cols-[312px_minmax(0,1fr)_248px] xl:grid-cols-[280px_minmax(0,1fr)_248px]">

            {/* Left sidebar skeleton */}
            <div className="hidden lg:block space-y-3">
              <div className="bg-white rounded-lg border border-[#e0e0e0] animate-pulse overflow-hidden">
                <div className="h-16 bg-gray-200"></div>

                <div className="px-4 pb-4 flex flex-col items-center">
                  <div className="w-20 h-20 rounded-full bg-gray-200 -mt-10 border-4 border-white"></div>
                  <div className="h-4 bg-gray-200 rounded w-24 mt-3"></div>
                  <div className="h-3 bg-gray-200 rounded w-32 mt-2"></div>
                  <div className="h-7 bg-gray-200 rounded-full w-full mt-4 mb-2"></div>
                </div>
              </div>
            </div>

            {/* Right sidebar skeleton */}
            <div className="hidden lg:block">
              <div className="bg-white rounded-lg border border-[#e0e0e0] p-4 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-36 mb-4"></div>

                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex gap-3 py-3">
                    <div className="w-12 h-12 rounded-full bg-gray-200 flex-shrink-0"></div>

                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-full"></div>
                      <div className="h-6 bg-gray-200 rounded-full w-20"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Activity feed skeleton */}
            <div className="space-y-3 lg:col-start-2 lg:row-start-1">
              <div className="bg-white rounded-lg border border-[#e0e0e0] p-5 animate-pulse">
                <div className="h-7 bg-gray-200 rounded w-40 mb-3"></div>
                <div className="h-4 bg-gray-200 rounded w-64"></div>
              </div>

              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-[#e0e0e0] p-4 animate-pulse">
                  <div className="flex gap-3">
                    <div className="w-12 h-12 rounded-full bg-gray-200 flex-shrink-0"></div>

                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                      <div className="h-3 bg-gray-200 rounded w-full mt-3"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#f4f2ee]">
      <Header />

      <main className="platform-shell flex-1 py-4 sm:py-6">
        <div className="mx-auto max-w-[1128px] px-3 sm:px-4 lg:px-5 grid grid-cols-1 gap-4 lg:grid-cols-[312px_minmax(0,1fr)_248px] xl:grid-cols-[280px_minmax(0,1fr)_248px]">

          {/* Left sidebar */}
          {sidebar}

          {/* Main activity content */}
          <div className="min-w-0 space-y-3">

            {/* Page header + filters */}
            <div className="bg-white rounded-lg border border-[#e0e0e0] px-4 sm:px-5 py-4 mb-2">

              {/* Page title */}
              <div className="flex items-center justify-between gap-2 mb-3">
                <h1 className="text-lg sm:text-xl font-semibold text-[#000000e6]">
                  All Activity
                </h1>

                <Link
                  href="/profile"
                  className="hidden sm:inline-flex items-center text-sm font-semibold text-[#0a66c2] hover:bg-[#0a66c21a] rounded px-2 py-1 transition"
                >
                  Back to profile
                </Link>
              </div>

              {/* Filter pills */}
              <div className="flex flex-wrap items-center gap-2">
                {filters
                  .filter(f => f.label !== 'All Activity')
                  .map(f => (
                    <button
                      key={f.key}
                      onClick={() => setFilter(f.key)}
                      className={`px-3.5 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                        filter === f.key
                          ? 'bg-[#057642] text-white shadow-sm'
                          : 'bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}{' '}
                      <span className={filter === f.key ? 'text-white/80' : 'text-slate-500'}>
                        ({counts[f.key]})
                      </span>
                    </button>
                  ))}
              </div>
            </div>

            {/* Results count */}
            <p className="text-xs text-[#00000099] px-1 py-1 mb-1">
              {filteredActivities.length}{' '}
              {filteredActivities.length === 1 ? 'result' : 'results'}
            </p>

            {/* Activity feed */}
            {filteredActivities.length > 0 ? (
              <div className="space-y-2">
                {filteredActivities.map(activity => {
                  if (
                    (activity.type === 'post' || activity.type === 'comment') &&
                    activity.postData
                  ) {
                    return (
                      <div key={activity.id} className="space-y-1">

                        {/* Activity information */}
                        <div className="flex items-center gap-2 px-1 text-xs text-slate-500 font-medium">
                          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#0a66c21a] flex items-center justify-center text-[#0a66c2]">
                            {activity.type === 'comment' ? (
                              <MessageCircle className="w-3 h-3" />
                            ) : (
                              <Pencil className="w-3 h-3" />
                            )}
                          </span>

                          <span>{activity.action}</span>
                          <span>•</span>
                          <span>{getTimeAgo(activity.timestamp)}</span>
                        </div>

                        {/* Post card */}
                        <PostCard
                          post={{
                            id: activity.postData.id,
                            content: activity.postData.content,
                            createdAt: new Date(activity.postData.createdAt),
                            author: {
                              id: activity.postData.author?.id || sidebarProfile?.user?.id || '',
                              name: activity.postData.author?.name || sidebarProfile?.user?.name || 'User',
                              image: activity.postData.author?.image || sidebarProfile?.user?.image || null,
                              profile: activity.postData.author?.profile || sidebarProfile?.profile || null,
                            },
                            _count: {
                              reactions: activity.postData._count?.reactions ?? activity.engagement.likes ?? 0,
                              comments: activity.postData._count?.comments ?? activity.engagement.comments ?? 0,
                              shares: activity.postData._count?.shares ?? activity.engagement.shares ?? 0,
                            },
                            reactions: activity.postData.reactions || [],
                            media: activity.postData.media || [],
                          }}
                          currentUserId={sidebarProfile?.user?.id || ''}
                          formatTimeAgo={(date: Date | string) => {
                            const parsedDate = date instanceof Date
                              ? date
                              : new Date(date)

                            if (Number.isNaN(parsedDate.getTime())) {
                              return ''
                            }

                            return getTimeAgo(parsedDate.toISOString())
                          }}
                          onDelete={(deletedId) => {
                            setActivities((prev) =>
                              prev.filter(
                                (a) =>
                                  a.id !== activity.id &&
                                  a.target?.url !== `/feed/${deletedId}`
                              )
                            )
                          }}
                        />
                      </div>
                    )
                  }

                  return (
                    <article
                      key={activity.id}
                      className="bg-white rounded-lg border border-[#e0e0e0] hover:border-[#b0b0b0] transition group shadow-sm"
                    >
                      <div className="flex gap-3 px-4 py-3.5">

                        {/* Type icon */}
                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#eef3f8] border border-[#dce6f1] flex items-center justify-center text-[#0a66c2]">
                          {getActivityIcon(activity.type)}
                        </div>

                        <div className="flex-1 min-w-0">

                          {/* Action line */}
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-[#000000e6] leading-snug">
                              {activity.action}
                            </p>

                            <span className="flex-shrink-0 text-xs text-[#00000099] flex items-center gap-1 mt-0.5">
                              <Globe className="w-3 h-3" />
                              {getTimeAgo(activity.timestamp)}
                            </span>
                          </div>

                          <span className="inline-block mt-0.5 text-xs font-medium text-[#00000099]">
                            {getTypeLabel(activity.type)}
                          </span>

                          {/* Own content preview */}
                          {activity.content && (
                            <p className="mt-2 text-sm text-[#000000cc] leading-relaxed whitespace-pre-wrap">
                              {activity.content}
                            </p>
                          )}

                          {/* Target card */}
                          {activity.target && (
                            <Link href={activity.target.url} className="block mt-2">
                              <div className="rounded border border-[#e0e0e0] overflow-hidden group-hover:border-[#b0b0b0] transition">
                                <div className="bg-[#f4f2ee] px-3 py-3 flex items-start gap-3">

                                  <div className="flex-shrink-0 w-9 h-9 rounded bg-[#0a66c21a] flex items-center justify-center text-[#0a66c2]">
                                    {['post', 'article'].includes(activity.type) ? (
                                      <FileText className="w-4 h-4" />
                                    ) : activity.type === 'share' ? (
                                      <Share2 className="w-4 h-4" />
                                    ) : (
                                      <Activity className="w-4 h-4" />
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[#0a66c2] group-hover:underline leading-snug">
                                      {activity.target.title}
                                    </p>

                                    <p className="text-xs text-[#00000099] mt-0.5">
                                      {activity.target.url}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </Link>
                          )}

                          {/* Engagement row */}
                          {Object.keys(activity.engagement).length > 0 && (
                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#00000099]">

                              {activity.engagement.likes !== undefined &&
                                activity.engagement.likes > 0 && (
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-4 h-4 rounded-full bg-[#0a66c2] flex items-center justify-center">
                                      <ThumbsUp className="w-2.5 h-2.5 text-white" />
                                    </span>
                                    {formatCount(activity.engagement.likes)}
                                  </span>
                                )}

                              {activity.engagement.comments !== undefined &&
                                activity.engagement.comments > 0 && (
                                  <span className="flex items-center gap-1.5">
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    {formatCount(activity.engagement.comments)} comments
                                  </span>
                                )}

                              {activity.engagement.shares !== undefined &&
                                activity.engagement.shares > 0 && (
                                  <span className="flex items-center gap-1.5">
                                    <Repeat2 className="w-3.5 h-3.5" />
                                    {formatCount(activity.engagement.shares)} reposts
                                  </span>
                                )}

                              {activity.engagement.views !== undefined &&
                                activity.engagement.views > 0 && (
                                  <span className="flex items-center gap-1.5">
                                    <Eye className="w-3.5 h-3.5" />
                                    {formatCount(activity.engagement.views)} views
                                  </span>
                                )}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              /* Empty state */
              <div className="bg-white rounded-lg border border-[#e0e0e0] px-5 py-12 text-center">
                <Calendar className="w-12 h-12 text-[#00000026] mx-auto mb-4" />

                <p className="text-[#000000e6] font-semibold mb-1">
                  No results found
                </p>

                <p className="text-sm text-[#00000099]">
                  Try a different filter or search term to see more of your activity.
                </p>
              </div>
            )}
          </div>

          {/* Right sidebar */}
          {rightSidebar}

        </div>
      </main>

      
    </div>
  )
}
