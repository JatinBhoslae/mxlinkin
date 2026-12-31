'use client'
/* eslint-disable @next/next/no-img-element */

export const dynamic = 'force-dynamic'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Footer } from '@/components/Footer'
import {
  Search,
  Plus,
  Users,
  Lock,
  Globe,
  MoreHorizontal,
  ExternalLink,
  LogOut,
  Trash2,
  Edit3,
  Loader2,
  Clock,
  Sparkles,
} from 'lucide-react'

interface GroupOwner {
  id: string
  name: string
  image?: string | null
}

interface Group {
  id: string
  name: string
  description?: string | null
  category?: string | null
  visibility: 'PUBLIC' | 'PRIVATE'
  memberCount: number
  postCount: number
  isMember: boolean
  isPending: boolean
  isOwner?: boolean
  createdAt: string
  owner: GroupOwner
}

interface DiscoverRecommendation {
  group: Group
  score: number
  reasons: string[]
}

export default function GroupsPage() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'my-groups' | 'discover'>('my-groups')
  const [myGroupsFilter, setMyGroupsFilter] = useState<'all' | 'joined' | 'requested'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterVisibility, setFilterVisibility] = useState<'all' | 'public' | 'private'>('all')

  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)
  const [recommendations, setRecommendations] = useState<Group[]>([])

  // Menu dropdown state
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  // Delete modal state
  const [groupToDelete, setGroupToDelete] = useState<Group | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Fetch groups
  const fetchGroups = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/groups?limit=100')
      const data = await res.json()
      if (res.ok && Array.isArray(data.groups)) {
        setGroups(data.groups)
      } else {
        setGroups([])
      }
    } catch (err) {
      console.error('Failed to fetch groups:', err)
      setGroups([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch recommendations
  const fetchRecommendations = useCallback(async () => {
    try {
      const res = await fetch('/api/groups/discover?limit=5')
      const data = await res.json()
      if (res.ok && Array.isArray(data.recommendations)) {
        const mapped = data.recommendations
          .map((r: DiscoverRecommendation) => r.group)
          .filter(Boolean)
        setRecommendations(mapped)
      }
    } catch (err) {
      console.error('Failed to fetch recommendations:', err)
    }
  }, [])

  useEffect(() => {
    fetchGroups()
    fetchRecommendations()
  }, [fetchGroups, fetchRecommendations])

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenuId(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Join group handler
  const handleJoinGroup = async (id: string, isPrivate: boolean) => {
    try {
      setActionLoadingId(id)
      const res = await fetch(`/api/groups/${id}/join`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))

      if (res.ok) {
        const isPending = isPrivate || data.status === 'PENDING'
        setGroups((prev) =>
          prev.map((g) => {
            if (g.id !== id) return g
            return {
              ...g,
              isMember: !isPending,
              isPending: isPending,
              memberCount: !isPending ? g.memberCount + 1 : g.memberCount,
            }
          })
        )
      }
    } catch (err) {
      console.error('Failed to join group:', err)
    } finally {
      setActionLoadingId(null)
    }
  }

  // Leave group handler
  const handleLeaveGroup = async (id: string) => {
    try {
      setActionLoadingId(id)
      setActiveMenuId(null)
      const res = await fetch(`/api/groups/${id}/leave`, { method: 'POST' })
      if (res.ok) {
        setGroups((prev) =>
          prev.map((g) => {
            if (g.id !== id) return g
            const wasMember = g.isMember
            return {
              ...g,
              isMember: false,
              isPending: false,
              memberCount: wasMember ? Math.max(0, g.memberCount - 1) : g.memberCount,
            }
          })
        )
      }
    } catch (err) {
      console.error('Failed to leave group:', err)
    } finally {
      setActionLoadingId(null)
    }
  }

  // Delete group handler
  const handleDeleteGroup = async () => {
    if (!groupToDelete) return
    try {
      setIsDeleting(true)
      const res = await fetch(`/api/groups/${groupToDelete.id}/delete`, {
        method: 'POST',
      })
      if (res.ok) {
        setGroups((prev) => prev.filter((g) => g.id !== groupToDelete.id))
        setGroupToDelete(null)
      }
    } catch (err) {
      console.error('Failed to delete group:', err)
    } finally {
      setIsDeleting(false)
    }
  }

  // Counts for tabs
  const myGroupsCount = useMemo(() => {
    return groups.filter((g) => g.isMember || g.isOwner || g.isPending).length
  }, [groups])

  const myJoinedCount = useMemo(() => {
    return groups.filter((g) => g.isMember || g.isOwner).length
  }, [groups])

  const myPendingCount = useMemo(() => {
    return groups.filter((g) => g.isPending).length
  }, [groups])

  const discoverCount = useMemo(() => {
    return groups.filter((g) => !g.isMember && !g.isOwner && !g.isPending).length
  }, [groups])

  // Filtered groups based on tab, visibility, search, and sub-filter
  const displayGroups = useMemo(() => {
    return groups.filter((g) => {
      // 1. Tab filtering
      if (activeTab === 'my-groups') {
        const belongsToUser = g.isMember || g.isOwner || g.isPending
        if (!belongsToUser) return false

        if (myGroupsFilter === 'joined' && !(g.isMember || g.isOwner)) return false
        if (myGroupsFilter === 'requested' && !g.isPending) return false
      } else {
        // Discover tab: groups user has not joined yet
        if (g.isMember || g.isOwner) return false
      }

      // 2. Visibility filter
      if (filterVisibility === 'public' && g.visibility !== 'PUBLIC') return false
      if (filterVisibility === 'private' && g.visibility !== 'PRIVATE') return false

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const nameMatch = g.name.toLowerCase().includes(q)
        const descMatch = (g.description || '').toLowerCase().includes(q)
        const catMatch = (g.category || '').toLowerCase().includes(q)
        if (!nameMatch && !descMatch && !catMatch) return false
      }

      return true
    })
  }, [groups, activeTab, myGroupsFilter, filterVisibility, searchQuery])

  // Recommended groups for right sidebar
  const sidebarRecommended = useMemo(() => {
    if (recommendations.length > 0) {
      return recommendations.slice(0, 3)
    }
    // Fallback: unjoined groups from the list
    return groups
      .filter((g) => !g.isMember && !g.isOwner && !g.isPending)
      .slice(0, 3)
  }, [recommendations, groups])

  const userName = session?.user?.name || 'Sanwariya Lal'
  const userImage = session?.user?.image || null

  return (
    <div className="mx-auto w-full max-w-[1128px] px-3 sm:px-4 py-4 sm:py-6">
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        {/* ============================================================== */}
        {/* LEFT COLUMN: MAIN GROUPS SECTION (70%)                         */}
        {/* ============================================================== */}
        <section className="lg:col-span-7 min-w-0">
          <div className="rounded-lg border border-gray-200 bg-white shadow-2xs overflow-hidden">
            {/* Header: Title and Create Group Button */}
            <div className="px-5 pt-5 pb-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Groups
                </h1>
                <p className="text-xs text-gray-500 mt-0.5">
                  Connect with communities of professionals around shared interests
                </p>
              </div>

              <Link
                href="/groups/create"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0a66c2] bg-white px-4 py-1.5 text-sm font-semibold text-[#0a66c2] hover:bg-blue-50 transition"
              >
                <Plus className="h-4 w-4" />
                <span>Create group</span>
              </Link>
            </div>

            {/* Search Bar */}
            <div className="p-4 border-b border-gray-100 bg-[#f9fafb]">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search groups by name, description, or category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-white pl-10 pr-4 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Group Type Filters (All Groups | Public | Private) */}
            <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setFilterVisibility('all')}
                className={`rounded-full px-3.5 py-1 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  filterVisibility === 'all'
                    ? 'border border-[#01754f] bg-[#e7f5ef] text-[#01754f]'
                    : 'border border-gray-300 text-gray-600 hover:bg-gray-100'
                }`}
              >
                All Groups
              </button>

              <button
                type="button"
                onClick={() => setFilterVisibility('public')}
                className={`rounded-full px-3.5 py-1 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  filterVisibility === 'public'
                    ? 'border border-[#01754f] bg-[#e7f5ef] text-[#01754f]'
                    : 'border border-gray-300 text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Public</span>
              </button>

              <button
                type="button"
                onClick={() => setFilterVisibility('private')}
                className={`rounded-full px-3.5 py-1 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  filterVisibility === 'private'
                    ? 'border border-[#01754f] bg-[#e7f5ef] text-[#01754f]'
                    : 'border border-gray-300 text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Private</span>
              </button>
            </div>

            {/* Navigation Tabs (My Groups | Discover) */}
            <div className="border-b border-gray-200 px-5 pt-2 flex items-center justify-between">
              <div className="flex gap-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('my-groups')}
                  className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
                    activeTab === 'my-groups'
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>My Groups</span>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 font-normal">
                    {myGroupsCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('discover')}
                  className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
                    activeTab === 'discover'
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Discover</span>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 font-normal">
                    {discoverCount}
                  </span>
                </button>
              </div>

              {/* Sub-filter for My Groups: Your Groups vs Requested */}
              {activeTab === 'my-groups' && myPendingCount > 0 && (
                <div className="flex items-center gap-1 text-xs pb-2">
                  <button
                    onClick={() => setMyGroupsFilter('all')}
                    className={`px-2.5 py-0.5 rounded-full font-medium transition ${
                      myGroupsFilter === 'all'
                        ? 'bg-gray-900 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    All ({myGroupsCount})
                  </button>
                  <button
                    onClick={() => setMyGroupsFilter('joined')}
                    className={`px-2.5 py-0.5 rounded-full font-medium transition ${
                      myGroupsFilter === 'joined'
                        ? 'bg-gray-900 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    Joined ({myJoinedCount})
                  </button>
                  <button
                    onClick={() => setMyGroupsFilter('requested')}
                    className={`px-2.5 py-0.5 rounded-full font-medium transition ${
                      myGroupsFilter === 'requested'
                        ? 'bg-amber-600 text-white'
                        : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                    }`}
                  >
                    Requested ({myPendingCount})
                  </button>
                </div>
              )}
            </div>

            {/* Loading State */}
            {loading && (
              <div className="py-16 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0a66c2]" />
                <p className="mt-3 text-sm text-gray-500">Loading groups...</p>
              </div>
            )}

            {/* Group List - LinkedIn-Style Vertical Rows */}
            {!loading && displayGroups.length > 0 && (
              <div className="divide-y divide-gray-100">
                {displayGroups.map((group) => {
                  const isActionLoading = actionLoadingId === group.id
                  const isOwner = group.isOwner
                  const isMember = group.isMember
                  const isPending = group.isPending

                  return (
                    <div
                      key={group.id}
                      className="p-4 sm:p-5 flex items-start gap-3.5 hover:bg-gray-50/60 transition group"
                    >
                      {/* Group Logo / Avatar */}
                      <Link
                        href={`/groups/${group.id}`}
                        className="flex-shrink-0"
                      >
                        <div className="h-14 w-14 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 border border-gray-200 flex items-center justify-center text-blue-700 font-bold text-lg shadow-2xs hover:opacity-90 transition">
                          {group.name ? group.name.substring(0, 2).toUpperCase() : 'GP'}
                        </div>
                      </Link>

                      {/* Group Details */}
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            href={`/groups/${group.id}`}
                            className="font-semibold text-gray-900 text-base hover:text-[#0a66c2] hover:underline truncate"
                          >
                            {group.name}
                          </Link>

                          {/* Visibility badge */}
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                            {group.visibility === 'PRIVATE' ? (
                              <>
                                <Lock className="h-3 w-3 text-gray-400" />
                                <span>Private</span>
                              </>
                            ) : (
                              <>
                                <Globe className="h-3 w-3 text-gray-400" />
                                <span>Public</span>
                              </>
                            )}
                          </span>

                          {/* User membership status badge */}
                          {isOwner && (
                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              Owner
                            </span>
                          )}
                          {!isOwner && isMember && (
                            <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                              Member
                            </span>
                          )}
                          {isPending && (
                            <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Requested
                            </span>
                          )}
                        </div>

                        {/* Member & Post counts */}
                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                          <span>{group.memberCount.toLocaleString()} {group.memberCount === 1 ? 'member' : 'members'}</span>
                          {group.postCount > 0 && (
                            <>
                              <span>•</span>
                              <span>{group.postCount} {group.postCount === 1 ? 'post' : 'posts'}</span>
                            </>
                          )}
                          {group.category && (
                            <>
                              <span>•</span>
                              <span className="capitalize">{group.category}</span>
                            </>
                          )}
                        </div>

                        {/* Description snippet */}
                        {group.description && (
                          <p className="text-xs sm:text-sm text-gray-600 line-clamp-2 mt-1.5 leading-relaxed">
                            {group.description}
                          </p>
                        )}
                      </div>

                      {/* Right Action / Three-Dot Menu */}
                      <div className="flex items-center gap-2 flex-shrink-0 self-center">
                        {/* On Discover tab or unjoined: Show Join button */}
                        {!isMember && !isOwner && !isPending && (
                          <button
                            type="button"
                            onClick={() => handleJoinGroup(group.id, group.visibility === 'PRIVATE')}
                            disabled={isActionLoading}
                            className="rounded-full border border-[#0a66c2] bg-white px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#0a66c2] hover:bg-blue-50 transition disabled:opacity-50"
                          >
                            {isActionLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              'Join'
                            )}
                          </button>
                        )}

                        {isPending && (
                          <button
                            type="button"
                            onClick={() => handleLeaveGroup(group.id)}
                            disabled={isActionLoading}
                            className="rounded-full border border-gray-300 bg-gray-50 px-3.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
                            title="Click to cancel membership request"
                          >
                            {isActionLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              'Requested'
                            )}
                          </button>
                        )}

                        {/* Three-dot menu for My Groups or joined groups */}
                        {(isMember || isOwner) && (
                          <div className="relative">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setActiveMenuId(activeMenuId === group.id ? null : group.id)
                              }}
                              className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition"
                              title="Group options"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {/* Dropdown Menu */}
                            {activeMenuId === group.id && (
                              <div
                                ref={menuRef}
                                className="absolute right-0 top-full z-20 mt-1 w-44 rounded-lg border border-gray-200 bg-white py-1 shadow-lg text-xs sm:text-sm text-gray-700"
                              >
                                <Link
                                  href={`/groups/${group.id}`}
                                  className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-gray-50 text-gray-700"
                                  onClick={() => setActiveMenuId(null)}
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
                                  <span>View group</span>
                                </Link>

                                {isOwner && (
                                  <Link
                                    href={`/groups/${group.id}`}
                                    className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-gray-50 text-gray-700"
                                    onClick={() => setActiveMenuId(null)}
                                  >
                                    <Edit3 className="h-3.5 w-3.5 text-gray-400" />
                                    <span>Manage group</span>
                                  </Link>
                                )}

                                {!isOwner && isMember && (
                                  <button
                                    type="button"
                                    onClick={() => handleLeaveGroup(group.id)}
                                    className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-red-50 text-red-600"
                                  >
                                    <LogOut className="h-3.5 w-3.5 text-red-500" />
                                    <span>Leave group</span>
                                  </button>
                                )}

                                {isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuId(null)
                                      setGroupToDelete(group)
                                    }}
                                    className="flex w-full items-center gap-2 px-3.5 py-2 hover:bg-red-50 text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                    <span>Delete group</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Empty State */}
            {!loading && displayGroups.length === 0 && (
              <div className="py-16 px-6 text-center">
                <div className="mx-auto h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-3">
                  <Users className="h-8 w-8" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">
                  No groups found
                </h3>
                <p className="text-sm text-gray-500 max-w-md mx-auto mb-5">
                  {searchQuery
                    ? `No groups matched "${searchQuery}". Try searching with different keywords or clearing your filters.`
                    : activeTab === 'my-groups'
                    ? "You haven't joined any groups yet. Discover groups to connect with like-minded professionals."
                    : 'No groups match your current filters. Check back soon for new communities.'}
                </p>

                <div className="flex items-center justify-center gap-3">
                  {searchQuery && (
                    <button
                      onClick={() => {
                        setSearchQuery('')
                        setFilterVisibility('all')
                      }}
                      className="rounded-full border border-gray-300 bg-white px-4 py-1.5 text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Clear search
                    </button>
                  )}
                  {activeTab === 'my-groups' && !searchQuery && (
                    <button
                      onClick={() => setActiveTab('discover')}
                      className="rounded-full bg-[#0a66c2] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#004182] transition shadow-xs"
                    >
                      Discover groups
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ============================================================== */}
        {/* RIGHT COLUMN: SIDEBAR (30%)                                    */}
        {/* ============================================================== */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-20">
          {/* Card 1: Recommended Groups ("Groups you might be interested in") */}
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-2xs">
            <h2 className="text-sm font-semibold text-gray-900 mb-3">
              Groups you might be interested in
            </h2>

            {sidebarRecommended.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {sidebarRecommended.map((rg) => (
                  <div key={rg.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-2.5">
                      <Link href={`/groups/${rg.id}`} className="flex-shrink-0">
                        <div className="h-10 w-10 rounded-md bg-blue-50 border border-gray-200 flex items-center justify-center text-blue-700 font-bold text-xs">
                          {rg.name ? rg.name.substring(0, 2).toUpperCase() : 'GP'}
                        </div>
                      </Link>

                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/groups/${rg.id}`}
                          className="font-semibold text-xs text-gray-900 hover:text-[#0a66c2] hover:underline truncate block"
                        >
                          {rg.name}
                        </Link>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {(rg.memberCount ?? 0).toLocaleString()} {(rg.memberCount ?? 0) === 1 ? 'member' : 'members'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleJoinGroup(rg.id, rg.visibility === 'PRIVATE')}
                        disabled={actionLoadingId === rg.id}
                        className="rounded-full border border-gray-400 hover:border-gray-600 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition flex-shrink-0"
                      >
                        {actionLoadingId === rg.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          'Join'
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 py-2">
                No recommended groups right now.
              </p>
            )}

            <div className="mt-3 pt-2.5 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('discover')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="text-xs font-semibold text-[#0a66c2] hover:underline flex items-center gap-1"
              >
                <span>Show all</span>
                <span>→</span>
              </button>
            </div>
          </div>

          {/* Card 2: MXLinkin Advertisement / Promotion Card */}
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-2xs text-center relative overflow-hidden">
            <div className="flex items-center justify-between text-[11px] text-gray-400 mb-2">
              <span className="font-medium text-gray-500">Promoted</span>
              <MoreHorizontal className="h-3.5 w-3.5" />
            </div>

            <div className="my-3 flex items-center justify-center gap-3">
              {userImage ? (
                <img
                  src={userImage}
                  alt={userName}
                  className="h-12 w-12 rounded-full object-cover border border-gray-200 shadow-2xs"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-700 font-bold text-base flex items-center justify-center border border-gray-200">
                  {userName.substring(0, 2).toUpperCase()}
                </div>
              )}

              <div className="h-12 w-12 rounded-xl bg-[#0a66c2] text-white flex items-center justify-center font-bold text-sm shadow-2xs">
                MX
              </div>
            </div>

            <p className="text-xs text-gray-700 font-medium px-2 leading-snug">
              <span className="font-semibold text-gray-900">{userName}</span>, explore relevant groups and discussions on MXLinkin
            </p>

            <p className="text-[11px] text-gray-500 mt-1">
              Get the latest industry news and professional discussions
            </p>

            <Link
              href="/groups/create"
              className="mt-3 block w-full rounded-full border border-[#0a66c2] py-1.5 text-xs font-semibold text-[#0a66c2] hover:bg-blue-50 transition"
            >
              Create a group
            </Link>
          </div>

          {/* Card 3: Shared Compact LinkedIn-Style Footer */}
          <Footer variant="compact" className="pt-1 pb-4" />
        </aside>
      </div>

      {/* Delete Confirmation Modal */}
      {groupToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                <Trash2 className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Delete Group</h3>
            </div>

            <p className="text-sm text-gray-600 mb-4 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-gray-900">&ldquo;{groupToDelete.name}&rdquo;</span>? This action cannot be undone and will remove the group for all members.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setGroupToDelete(null)}
                disabled={isDeleting}
                className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteGroup}
                disabled={isDeleting}
                className="rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
