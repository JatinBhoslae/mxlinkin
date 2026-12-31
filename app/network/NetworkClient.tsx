'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSession } from 'next-auth/react'
import {
  Users,
  UserPlus,
  UsersRound,
  CalendarDays,
  Building2,
  Newspaper,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  X,
  UserCheck,
  Check,
  MessageSquare,
  ThumbsUp,
  Sparkles,
  Briefcase,
  Trophy,
} from 'lucide-react'

export interface UserSummary {
  id: string
  name: string | null
  image?: string | null
  email?: string | null
  profile?: {
    headline?: string | null
    company?: string | null
    experiences?: Array<{
      title: string
      company: string
    }>
  } | null
  userBadges?: Array<{ id: string }>
}

export interface InvitationItem {
  id: string
  fromUserId: string
  toUserId: string
  status: string
  createdAt: string
  note?: string | null
  fromUser?: UserSummary
  metadata?: {
    followsYou?: boolean
    mutualConnectionsCount?: number
  }
}

export interface NetworkSummary {
  connections: number
  following: number
  followers: number
  groups: number
  events: number
  pages: number
  newsletters: number
  invitations: number
  verifications: number
}

export interface PuzzleItem {
  slug: string
  name: string
  number: string
  difficulty: string
  eta: string
  players: string
  icon: string
  bg: string
}

export interface ProfileViewer {
  id: string
  name: string
  image?: string | null
  headline: string
  company?: string | null
  isVerified?: boolean
  viewedAt?: string | Date
}

export interface SuggestedUser {
  id: string
  name: string
  email?: string | null
  image?: string | null
  headline: string
  company?: string | null
  isVerified?: boolean
  mutualConnections: number
}

export interface CompanyItem {
  id: string
  name: string
  logoUrl?: string | null
  industry?: string | null
  followersCount: number
}

export interface ActivityItem {
  id: string
  type: string
  actor: {
    id: string
    name: string
    image?: string | null
    headline: string
    isVerified?: boolean
  }
  title: string
  description: string
  timeAgo: string
  date: string | Date
  stats?: {
    reactions?: number
    comments?: number
  }
}

export interface NetworkInitialData {
  summary: NetworkSummary
  invitations: InvitationItem[]
  suggestions: SuggestedUser[]
  profileViewers: ProfileViewer[]
  companies: CompanyItem[]
  activities: ActivityItem[]
  currentUserId: string
}

interface NetworkClientProps {
  initialData?: NetworkInitialData
}

const PUZZLE_ITEMS: PuzzleItem[] = [
  {
    slug: 'zip',
    name: 'Zip',
    number: '#608',
    difficulty: 'Easy',
    eta: '2 min',
    players: '79 connections played',
    icon: '⚡',
    bg: 'bg-[#E86034]',
  },
  {
    slug: 'mini',
    name: 'Mini',
    number: '#160',
    difficulty: 'Easy',
    eta: '3 min',
    players: '41 connections played',
    icon: '🔤',
    bg: 'bg-[#EAB308]',
  },
  {
    slug: 'sudoku',
    name: 'Sudoku',
    number: '#461',
    difficulty: 'Medium',
    eta: '5 min',
    players: '35 connections played',
    icon: '🔢',
    bg: 'bg-[#10B981]',
  },
  {
    slug: 'queens',
    name: 'Queens',
    number: '#88',
    difficulty: 'Medium',
    eta: '4 min',
    players: '52 connections played',
    icon: '👑',
    bg: 'bg-[#8B5CF6]',
  },
  {
    slug: 'tango',
    name: 'Tango',
    number: '#54',
    difficulty: 'Medium',
    eta: '4 min',
    players: '38 connections played',
    icon: '🎯',
    bg: 'bg-[#EC4899]',
  },
  {
    slug: 'crossclimb',
    name: 'Crossclimb',
    number: '#120',
    difficulty: 'Hard',
    eta: '6 min',
    players: '29 connections played',
    icon: '🧗',
    bg: 'bg-[#3B82F6]',
  },
  {
    slug: 'pinpoint',
    name: 'Pinpoint',
    number: '#42',
    difficulty: 'Hard',
    eta: '4 min',
    players: '45 connections played',
    icon: '📍',
    bg: 'bg-[#14B8A6]',
  },
]

export default function NetworkClient({ initialData }: NetworkClientProps) {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'grow' | 'catchup'>('grow')
  const [catchupFilter, setCatchupFilter] = useState<'all' | 'jobs' | 'milestones' | 'posts'>('all')

  const [invitations, setInvitations] = useState<InvitationItem[]>(initialData?.invitations || [])
  const [summary, setSummary] = useState<NetworkSummary>(
    initialData?.summary || {
      connections: 0,
      following: 0,
      followers: 0,
      groups: 0,
      events: 0,
      pages: 0,
      newsletters: 0,
      invitations: 0,
      verifications: 0,
    }
  )

  const [profileViewers, setProfileViewers] = useState<ProfileViewer[]>(initialData?.profileViewers || [])
  const [dismissedViewerIds, setDismissedViewerIds] = useState<Set<string>>(new Set())

  const [suggestions, setSuggestions] = useState<SuggestedUser[]>(initialData?.suggestions || [])
  const [dismissedSuggestionIds, setDismissedSuggestionIds] = useState<Set<string>>(new Set())
  const [connectedUserIds, setConnectedUserIds] = useState<Set<string>>(new Set())
  const [connectingUserId, setConnectingUserId] = useState<string | null>(null)

  const [companies, setCompanies] = useState<CompanyItem[]>(initialData?.companies || [])
  const [followedCompanyIds, setFollowedCompanyIds] = useState<Set<string>>(new Set())

  const [activities, setActivities] = useState<ActivityItem[]>(initialData?.activities || [])
  const [congratulatedIds, setCongratulatedIds] = useState<Set<string>>(new Set())

  const [loading, setLoading] = useState(!initialData)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [processingInvitationId, setProcessingInvitationId] = useState<string | null>(null)

  const puzzlesScrollRef = useRef<HTMLDivElement>(null)
  const viewersScrollRef = useRef<HTMLDivElement>(null)

  const currentUserId = initialData?.currentUserId || session?.user?.id

  // Synchronize summary if initialData changes
  useEffect(() => {
    if (initialData?.summary) {
      setSummary(initialData.summary)
    }
  }, [initialData?.summary])

  // Refresh summary when window gains focus (e.g. after subscribing/unsubscribing in another tab or subpage)
  useEffect(() => {
    const fetchLatestSummary = async () => {
      try {
        const res = await fetch('/api/network/summary')
        if (res.ok) {
          const data = await res.json()
          setSummary((prev) => ({ ...prev, ...data }))
        }
      } catch {
        // ignore
      }
    }

    window.addEventListener('focus', fetchLatestSummary)
    return () => window.removeEventListener('focus', fetchLatestSummary)
  }, [])

  // If initialData was not provided, fetch on client
  useEffect(() => {
    if (initialData) return

    let isMounted = true

    const loadData = async () => {
      try {
        setLoading(true)
        const [
          summaryRes,
          requestsRes,
          suggestionsRes,
          viewersRes,
          pagesRes,
          activityRes,
        ] = await Promise.all([
          fetch('/api/network/summary'),
          fetch('/api/network/requests?type=incoming'),
          fetch('/api/network/suggestions?limit=12'),
          fetch('/api/network/profile-viewers'),
          fetch('/api/network/pages?recommended=true'),
          fetch('/api/network/activity'),
        ])

        if (!isMounted) return

        if (summaryRes.ok) {
          const summaryData = await summaryRes.json()
          setSummary((prev) => ({ ...prev, ...summaryData }))
        }

        if (requestsRes.ok) {
          const reqData = await requestsRes.json()
          setInvitations(reqData.requests || [])
        }

        if (suggestionsRes.ok) {
          const sugData = await suggestionsRes.json()
          setSuggestions(sugData.suggestions || [])
        }

        if (viewersRes.ok) {
          const viewData = await viewersRes.json()
          setProfileViewers(viewData.viewers || [])
        }

        if (pagesRes.ok) {
          const pagesData = await pagesRes.json()
          const rawPages = pagesData.pages || pagesData.companies || []
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          setCompanies(rawPages.slice(0, 6).map((c: any) => ({
            id: c.id,
            name: c.name,
            logoUrl: c.logo || c.logoUrl || null,
            industry: c.industry || 'Technology & Services',
            followersCount: c.followerCount || c._count?.followers || 120,
          })))
        }

        if (activityRes.ok) {
          const actData = await activityRes.json()
          setActivities(actData.activities || [])
        }
      } catch (err) {
        console.error('Failed to load network page data:', err)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadData()

    return () => {
      isMounted = false
    }
  }, [initialData, currentUserId])

  // Manage Items for Left Sidebar
  const manageItems = useMemo(
    () => [
      {
        label: 'Connections',
        count: summary.connections,
        href: '/network/connections',
        icon: Users,
      },
      {
        label: 'Following & Followers',
        count: summary.following + summary.followers,
        href: '/network/following',
        icon: UserPlus,
      },
      {
        label: 'Groups',
        count: summary.groups,
        href: '/groups',
        icon: UsersRound,
      },
      {
        label: 'Events',
        count: summary.events,
        href: '/events',
        icon: CalendarDays,
      },
      {
        label: 'Pages',
        count: summary.pages,
        href: '/network/pages',
        icon: Building2,
      },
      {
        label: 'Newsletters',
        count: summary.newsletters,
        href: '/network/newsletters',
        icon: Newspaper,
      },
      {
        label: 'Network Verifications',
        count: summary.verifications,
        href: '/profile/badges',
        icon: ShieldCheck,
      },
    ],
    [summary]
  )

  // Respond to invitation (Accept / Ignore)
  const respondToInvitation = async (id: string, action: 'accept' | 'reject') => {
    try {
      setProcessingInvitationId(id)
      const res = await fetch(`/api/network/requests/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })

      if (!res.ok) {
        throw new Error('Failed to update invitation')
      }

      setInvitations((current) => current.filter((item) => item.id !== id))
      setSummary((current) => ({
        ...current,
        invitations: Math.max(0, current.invitations - 1),
        connections: action === 'accept' ? current.connections + 1 : current.connections,
      }))
      setFeedback(action === 'accept' ? 'Invitation accepted.' : 'Invitation ignored.')
      setTimeout(() => setFeedback(null), 2500)
    } catch (err) {
      console.error('Failed to respond to invitation:', err)
      setFeedback('Unable to update invitation right now.')
      setTimeout(() => setFeedback(null), 2500)
    } finally {
      setProcessingInvitationId(null)
    }
  }

  // Connect with suggested user
  const handleConnect = async (toUserId: string) => {
    if (connectedUserIds.has(toUserId) || connectingUserId) return

    try {
      setConnectingUserId(toUserId)
      const res = await fetch('/api/network/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toUserId }),
      })

      if (res.ok) {
        setConnectedUserIds((prev) => new Set([...Array.from(prev), toUserId]))
        setFeedback('Connection request sent.')
        setTimeout(() => setFeedback(null), 2500)
      } else {
        const errorData = await res.json()
        setFeedback(errorData.message || 'Could not send connection request.')
        setTimeout(() => setFeedback(null), 2500)
      }
    } catch (err) {
      console.error('Failed to connect:', err)
      setFeedback('Failed to send connection request.')
      setTimeout(() => setFeedback(null), 2500)
    } finally {
      setConnectingUserId(null)
    }
  }

  // Toggle company follow
  const handleToggleFollowCompany = async (companyId: string) => {
    const isFollowed = followedCompanyIds.has(companyId)
    setFollowedCompanyIds((prev) => {
      const next = new Set(prev)
      if (isFollowed) next.delete(companyId)
      else next.add(companyId)
      return next
    })

    // Also update summary count
    setSummary((prev) => ({
      ...prev,
      pages: isFollowed ? Math.max(0, prev.pages - 1) : prev.pages + 1,
    }))

    try {
      await fetch(`/api/companies/${companyId}/follow`, {
        method: isFollowed ? 'DELETE' : 'POST',
      })
    } catch (err) {
      console.error('Error toggling company follow:', err)
    }
  }

  // Carousel scroll helpers
  const scrollCarousel = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (!ref.current) return
    const offset = direction === 'left' ? -280 : 280
    ref.current.scrollBy({ left: offset, behavior: 'smooth' })
  }

  const visibleViewers = profileViewers.filter((v) => !dismissedViewerIds.has(v.id))
  const visibleSuggestions = suggestions.filter((s) => !dismissedSuggestionIds.has(s.id))

  const filteredActivities = useMemo(() => {
    if (catchupFilter === 'all') return activities
    if (catchupFilter === 'jobs') return activities.filter((a) => a.type === 'JOB_CHANGE')
    if (catchupFilter === 'milestones') return activities.filter((a) => a.type === 'WORK_ANNIVERSARY' || a.type === 'JOB_CHANGE')
    if (catchupFilter === 'posts') return activities.filter((a) => a.type === 'POST_SHARED')
    return activities
  }, [activities, catchupFilter])

  return (
    <div className="mx-auto max-w-[1140px] px-3 sm:px-4 lg:px-6">
      {/* Toast Feedback */}
      {feedback && (
        <div className="fixed bottom-6 right-6 z-50 rounded-lg bg-[#0A66C2] px-4 py-2.5 text-sm font-medium text-white shadow-lg animate-in fade-in slide-in-from-bottom-2">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* ========================================================= */}
        {/* 1. Left Sidebar – Manage My Network (approx 25%-30% width) */}
        {/* ========================================================= */}
        <aside className="lg:col-span-4 xl:col-span-3 sticky top-20">
          <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
            <div className="border-b border-[#E5E7EB] px-4 py-3.5">
              <h2 className="text-[15px] font-semibold text-slate-900 leading-tight">
                Manage my network
              </h2>
            </div>

            <div className="divide-y divide-[#E5E7EB]/70">
              {manageItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group flex items-center justify-between px-4 py-2.5 hover:bg-[#F3F6F8] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="h-5 w-5 shrink-0 text-slate-500 group-hover:text-slate-700 transition-colors" />
                      <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 truncate">
                        {item.label}
                      </span>
                    </div>
                    <span className="text-sm font-normal text-slate-500 group-hover:text-slate-800 shrink-0 ml-2">
                      {loading ? '—' : item.count.toLocaleString()}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
        </aside>

        {/* ========================================================= */}
        {/* 2. Main Content – Grow / Catch Up (approx 70%-75% width)   */}
        {/* ========================================================= */}
        <main className="lg:col-span-8 xl:col-span-9 space-y-4">
          {/* Top Horizontal Tab Card */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white px-4 shadow-xs">
            <div className="flex items-center gap-6 border-b border-transparent">
              <button
                type="button"
                onClick={() => setActiveTab('grow')}
                className={`py-3 px-2 text-sm font-semibold border-b-2 transition-all ${
                  activeTab === 'grow'
                    ? 'border-[#0A66C2] text-[#0A66C2]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Grow
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('catchup')}
                className={`py-3 px-2 text-sm font-semibold border-b-2 transition-all ${
                  activeTab === 'catchup'
                    ? 'border-[#0A66C2] text-[#0A66C2]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Catch up
              </button>
            </div>
          </div>

          {/* ========================================================= */}
          {/* GROW TAB                                                  */}
          {/* ========================================================= */}
          {activeTab === 'grow' ? (
            <div className="space-y-4">
              {/* 1. Invitations Section */}
              <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
                  <h3 className="text-[15px] font-semibold text-slate-900">
                    Invitations {invitations.length > 0 && `(${invitations.length})`}
                  </h3>
                  {invitations.length > 0 && (
                    <Link
                      href="/network/invitations"
                      className="text-sm font-semibold text-slate-600 hover:text-[#0A66C2] transition-colors"
                    >
                      Show all ({invitations.length})
                    </Link>
                  )}
                </div>

                {loading ? (
                  <div className="p-6 text-center">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#0A66C2] border-t-transparent" />
                    <p className="mt-2 text-xs text-slate-500">Loading invitations...</p>
                  </div>
                ) : invitations.length === 0 ? (
                  <div className="p-6 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-2">
                      <UserCheck className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800">No pending invitations</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Manage your invitations or check out the suggestions below to expand your network.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB]/70">
                    {invitations.map((invitation) => {
                      const user = invitation.fromUser
                      const displayName = user?.name || user?.email || 'MXLinkin Member'
                      const isVerified = (user?.userBadges?.length || 0) > 0
                      const designation =
                        user?.profile?.experiences?.[0]?.title ||
                        user?.profile?.headline ||
                        'Professional Member'
                      const company =
                        user?.profile?.experiences?.[0]?.company ||
                        user?.profile?.company ||
                        null
                      const mutuals = invitation.metadata?.mutualConnectionsCount || 0

                      return (
                        <div
                          key={invitation.id}
                          className="flex items-center justify-between p-4 hover:bg-[#F3F6F8] transition-colors gap-3"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <Link
                              href={`/profile/${user?.id || ''}`}
                              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100"
                            >
                              {user?.image ? (
                                <Image
                                  src={user.image}
                                  alt={displayName}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-[#0A66C2] text-lg font-bold text-white">
                                  {displayName.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </Link>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Link
                                  href={`/profile/${user?.id || ''}`}
                                  className="text-sm font-semibold text-slate-900 hover:text-[#0A66C2] hover:underline truncate"
                                >
                                  {displayName}
                                </Link>
                                {isVerified && (
                                  <span title="Verified member" className="inline-flex items-center">
                                    <ShieldCheck className="h-4 w-4 text-[#0A66C2] shrink-0" />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 truncate">{designation}</p>
                              {company && (
                                <p className="text-[11px] text-slate-500 truncate">{company}</p>
                              )}
                              {mutuals > 0 && (
                                <p className="mt-0.5 text-[11px] text-slate-500 flex items-center gap-1">
                                  <Users className="h-3 w-3 text-slate-400" />
                                  <span>{mutuals} mutual connection{mutuals > 1 ? 's' : ''}</span>
                                </p>
                              )}
                              {invitation.note && (
                                <p className="mt-1 text-xs italic text-slate-600 bg-slate-50 p-1.5 rounded-md border border-slate-200">
                                  &ldquo;{invitation.note}&rdquo;
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={processingInvitationId === invitation.id}
                              onClick={() => void respondToInvitation(invitation.id, 'reject')}
                              className="h-9 px-4 text-xs font-semibold rounded-full border border-slate-400 text-slate-600 hover:bg-slate-100 hover:border-slate-500 transition-colors disabled:opacity-50"
                            >
                              Ignore
                            </button>
                            <button
                              type="button"
                              disabled={processingInvitationId === invitation.id}
                              onClick={() => void respondToInvitation(invitation.id, 'accept')}
                              className="h-9 px-5 text-xs font-semibold rounded-full bg-[#0A66C2] text-white hover:bg-[#004182] shadow-xs transition-colors disabled:opacity-50"
                            >
                              Accept
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* 2. Today's Puzzles Carousel */}
              <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-[15px] font-semibold text-slate-900 leading-tight">
                      Today&apos;s puzzles
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Quick games to challenge your mind</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => scrollCarousel(puzzlesScrollRef, 'left')}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 transition-colors"
                      title="Previous puzzles"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollCarousel(puzzlesScrollRef, 'right')}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 transition-colors"
                      title="Next puzzles"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div
                  ref={puzzlesScrollRef}
                  className="flex gap-3.5 overflow-x-auto pb-2 scroll-smooth no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {PUZZLE_ITEMS.map((puzzle) => (
                    <div
                      key={puzzle.slug}
                      className="flex w-[210px] shrink-0 flex-col justify-between rounded-xl border border-[#E5E7EB] p-3.5 hover:shadow-md transition-shadow bg-white"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${puzzle.bg} text-white text-lg shadow-xs`}
                          >
                            {puzzle.icon}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 truncate">
                              {puzzle.name}
                            </h4>
                            <p className="text-[11px] text-slate-500">
                              {puzzle.number} · {puzzle.difficulty}
                            </p>
                          </div>
                        </div>

                        <p className="mt-3 text-xs text-slate-600 font-medium">
                          {puzzle.players}
                        </p>
                      </div>

                      <Link
                        href={`/games/${puzzle.slug}`}
                        className="mt-4 block w-full rounded-full border border-[#0A66C2] py-1.5 text-center text-xs font-semibold text-[#0A66C2] hover:bg-[#0A66C2]/10 transition-colors"
                      >
                        Solve
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. People Who Viewed Your Profile Carousel */}
              {visibleViewers.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-[15px] font-semibold text-slate-900 leading-tight">
                        People who viewed your profile
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Professionals who recently checked your background</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href="/profile/analytics"
                        className="text-xs font-semibold text-[#0A66C2] hover:underline mr-1"
                      >
                        View all
                      </Link>
                      <button
                        type="button"
                        onClick={() => scrollCarousel(viewersScrollRef, 'left')}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 transition-colors"
                        title="Previous viewers"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel(viewersScrollRef, 'right')}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-600 hover:bg-slate-100 transition-colors"
                        title="Next viewers"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    ref={viewersScrollRef}
                    className="flex gap-3.5 overflow-x-auto pb-2 scroll-smooth no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                  >
                    {visibleViewers.map((viewer) => (
                      <div
                        key={viewer.id}
                        className="relative flex w-[190px] shrink-0 flex-col justify-between overflow-hidden rounded-xl border border-[#E5E7EB] bg-white hover:shadow-md transition-shadow"
                      >
                        {/* Dismiss button */}
                        <button
                          type="button"
                          onClick={() =>
                            setDismissedViewerIds((prev) => new Set([...Array.from(prev), viewer.id]))
                          }
                          className="absolute top-1.5 right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
                          title="Dismiss suggestion"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>

                        <div>
                          {/* Banner */}
                          <div className="h-12 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-slate-700" />

                          {/* Avatar */}
                          <div className="-mt-6 flex justify-center">
                            <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-xs">
                              {viewer.image ? (
                                <Image
                                  src={viewer.image}
                                  alt={viewer.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-[#0A66C2] text-base font-bold text-white">
                                  {viewer.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Info */}
                          <div className="px-3 pt-2 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <h4 className="text-xs font-semibold text-slate-900 truncate">
                                {viewer.name}
                              </h4>
                              {viewer.isVerified && (
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0A66C2] shrink-0" />
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2 leading-snug">
                              {viewer.headline}
                            </p>
                            {viewer.company && (
                              <p className="mt-1 text-[10px] text-slate-400 truncate">
                                {viewer.company}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="p-3 pt-2">
                          <Link
                            href={`/profile/${viewer.id}`}
                            className="block w-full rounded-full border border-[#0A66C2] py-1 text-center text-xs font-semibold text-[#0A66C2] hover:bg-[#0A66C2]/10 transition-colors"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. People You May Know Grid */}
              <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-[15px] font-semibold text-slate-900 leading-tight">
                      People you may know
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">Expand your professional network</p>
                  </div>
                  <Link
                    href="/network/people-you-may-know"
                    className="text-xs font-semibold text-[#0A66C2] hover:underline"
                  >
                    See all
                  </Link>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                      <div
                        key={i}
                        className="animate-pulse rounded-xl border border-slate-200 p-4 h-48 bg-slate-50"
                      />
                    ))}
                  </div>
                ) : visibleSuggestions.length === 0 ? (
                  <p className="text-center py-6 text-xs text-slate-500">
                    No new recommendations at the moment.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {visibleSuggestions.map((user) => {
                      const isConnected = connectedUserIds.has(user.id)
                      const isConnecting = connectingUserId === user.id

                      return (
                        <div
                          key={user.id}
                          className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#E5E7EB] bg-white hover:shadow-md transition-shadow"
                        >
                          {/* Dismiss button */}
                          <button
                            type="button"
                            onClick={() =>
                              setDismissedSuggestionIds((prev) => new Set([...Array.from(prev), user.id]))
                            }
                            className="absolute top-1.5 right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
                            title="Dismiss"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>

                          <div>
                            {/* Banner */}
                            <div className="h-14 w-full bg-gradient-to-r from-slate-200 via-blue-100 to-indigo-100" />

                            {/* Avatar */}
                            <div className="-mt-8 flex justify-center">
                              <Link
                                href={`/profile/${user.id}`}
                                className="relative h-16 w-16 overflow-hidden rounded-full border-[3px] border-white bg-slate-100 shadow-xs"
                              >
                                {user.image ? (
                                  <Image
                                    src={user.image}
                                    alt={user.name}
                                    fill
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-[#0A66C2] text-lg font-bold text-white">
                                    {user.name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </Link>
                            </div>

                            {/* Info */}
                            <div className="px-3 pt-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Link
                                  href={`/profile/${user.id}`}
                                  className="text-sm font-semibold text-slate-900 hover:text-[#0A66C2] hover:underline truncate"
                                >
                                  {user.name}
                                </Link>
                                {user.isVerified && (
                                  <ShieldCheck className="h-3.5 w-3.5 text-[#0A66C2] shrink-0" />
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500 line-clamp-2 leading-snug min-h-[32px]">
                                {user.headline}
                              </p>
                              <p className="mt-1.5 text-[11px] text-slate-400 min-h-[16px] truncate">
                                {user.mutualConnections > 0
                                  ? `${user.mutualConnections} mutual connection${user.mutualConnections > 1 ? 's' : ''}`
                                  : user.company || 'Based on your profile'}
                              </p>
                            </div>
                          </div>

                          <div className="p-3 pt-2">
                            <button
                              type="button"
                              disabled={isConnected || isConnecting}
                              onClick={() => void handleConnect(user.id)}
                              className={`w-full py-1.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                                isConnected
                                  ? 'border border-slate-300 bg-slate-100 text-slate-600 cursor-default'
                                  : 'border border-[#0A66C2] text-[#0A66C2] hover:bg-[#0A66C2]/10'
                              }`}
                            >
                              {isConnected ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Pending</span>
                                </>
                              ) : isConnecting ? (
                                <span>Connecting...</span>
                              ) : (
                                <>
                                  <UserPlus className="h-3.5 w-3.5" />
                                  <span>Connect</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* 5. Companies / Pages to follow */}
              {companies.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-[15px] font-semibold text-slate-900 leading-tight">
                        Companies you may want to follow
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">Stay updated with industry leaders</p>
                    </div>
                    <Link
                      href="/network/pages"
                      className="text-xs font-semibold text-[#0A66C2] hover:underline"
                    >
                      See all
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    {companies.map((company) => {
                      const isFollowed = followedCompanyIds.has(company.id)
                      return (
                        <div
                          key={company.id}
                          className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] p-3.5 hover:shadow-md transition-shadow bg-white"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white overflow-hidden">
                              {company.logoUrl ? (
                                <Image
                                  src={company.logoUrl}
                                  alt={company.name}
                                  width={48}
                                  height={48}
                                  className="object-contain"
                                />
                              ) : (
                                <Building2 className="h-6 w-6 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-semibold text-slate-900 truncate">
                                {company.name}
                              </h4>
                              <p className="text-xs text-slate-500 truncate">{company.industry}</p>
                              <p className="text-[11px] text-slate-400">
                                {company.followersCount.toLocaleString()} followers
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleToggleFollowCompany(company.id)}
                            className={`mt-3 w-full py-1.5 rounded-full text-xs font-semibold transition-colors ${
                              isFollowed
                                ? 'border border-slate-300 bg-slate-100 text-slate-600'
                                : 'border border-[#0A66C2] text-[#0A66C2] hover:bg-[#0A66C2]/10'
                            }`}
                          >
                            {isFollowed ? 'Following' : '+ Follow'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ========================================================= */
            /* CATCH UP TAB                                              */
            /* ========================================================= */
            <div className="space-y-4">
              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-xs">
                {(['all', 'jobs', 'milestones', 'posts'] as const).map((filterKey) => {
                  const labels = {
                    all: 'All updates',
                    jobs: 'Job changes',
                    milestones: 'Celebrations',
                    posts: 'Recent posts',
                  }
                  return (
                    <button
                      key={filterKey}
                      type="button"
                      onClick={() => setCatchupFilter(filterKey)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        catchupFilter === filterKey
                          ? 'bg-[#0A66C2] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {labels[filterKey]}
                    </button>
                  )
                })}
              </div>

              {/* Catch Up Feed Items */}
              <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xs">
                <div className="border-b border-[#E5E7EB] px-4 py-3">
                  <h3 className="text-[15px] font-semibold text-slate-900">
                    Network updates & Catch up
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Celebrate milestones and recent activity from your connections</p>
                </div>

                {loading ? (
                  <div className="p-8 text-center">
                    <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#0A66C2] border-t-transparent" />
                    <p className="mt-2 text-xs text-slate-500">Loading network updates...</p>
                  </div>
                ) : filteredActivities.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 mb-2">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800">No recent updates in this category</p>
                    <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                      Connect with more colleagues and professionals in the Grow tab to catch up on their latest achievements.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('grow')}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004182] transition-colors"
                    >
                      <span>Explore connections</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB]/70">
                    {filteredActivities.map((act) => {
                      const isCongratulated = congratulatedIds.has(act.id)

                      return (
                        <div
                          key={act.id}
                          className="flex items-start justify-between p-4 hover:bg-[#F3F6F8] transition-colors gap-3"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <Link
                              href={`/profile/${act.actor.id}`}
                              className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 mt-0.5"
                            >
                              {act.actor.image ? (
                                <Image
                                  src={act.actor.image}
                                  alt={act.actor.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-[#0A66C2] text-sm font-bold text-white">
                                  {act.actor.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </Link>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Link
                                  href={`/profile/${act.actor.id}`}
                                  className="text-sm font-semibold text-slate-900 hover:text-[#0A66C2] hover:underline"
                                >
                                  {act.actor.name}
                                </Link>
                                {act.actor.isVerified && (
                                  <ShieldCheck className="h-4 w-4 text-[#0A66C2] shrink-0" />
                                )}
                                <span className="text-xs text-slate-500">· {act.timeAgo}</span>
                              </div>

                              <div className="mt-1 flex items-center gap-1.5">
                                {act.type === 'JOB_CHANGE' && (
                                  <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#0A66C2]">
                                    <Briefcase className="h-3 w-3" />
                                    New Position
                                  </span>
                                )}
                                {act.type === 'WORK_ANNIVERSARY' && (
                                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                    <Trophy className="h-3 w-3" />
                                    Milestone
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 text-sm text-slate-800 font-medium">
                                {act.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                                {act.description}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {act.type === 'JOB_CHANGE' || act.type === 'WORK_ANNIVERSARY' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setCongratulatedIds((prev) => new Set([...Array.from(prev), act.id]))
                                }
                                className={`rounded-full px-4 py-1.5 text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                                  isCongratulated
                                    ? 'bg-slate-100 text-slate-600 border border-slate-300'
                                    : 'border border-[#0A66C2] text-[#0A66C2] hover:bg-[#0A66C2]/10'
                                }`}
                              >
                                {isCongratulated ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Sent!</span>
                                  </>
                                ) : (
                                  <>
                                    <ThumbsUp className="h-3.5 w-3.5" />
                                    <span>Say Congrats</span>
                                  </>
                                )}
                              </button>
                            ) : (
                              <Link
                                href="/feed"
                                className="rounded-full border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors flex items-center gap-1"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                <span>View</span>
                              </Link>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
