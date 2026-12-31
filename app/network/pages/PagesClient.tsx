'use client'
/* eslint-disable @next/next/no-img-element */

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Footer } from '@/components/Footer'
import {
  Building2,
  MoreHorizontal,
  Loader2,
  Check,
  Search,
  Sparkles,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'

interface FollowedPage {
  id: string
  name: string
  tagline?: string | null
  description?: string | null
  industry?: string | null
  location?: string | null
  logo?: string | null
  website?: string | null
  followerCount: number
  jobCount?: number
  isFollowing: boolean
  followedAt?: string
}

interface RecommendedCompany {
  id: string
  name: string
  tagline?: string | null
  logo?: string | null
  followerCount: number
}

export default function PagesClient() {
  const { data: session } = useSession()
  const [pages, setPages] = useState<FollowedPage[]>([])
  const [recommended, setRecommended] = useState<RecommendedCompany | null>(null)
  const [userProfileImage, setUserProfileImage] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [promotedFollowing, setPromotedFollowing] = useState(false)
  const [promotedBusy, setPromotedBusy] = useState(false)

  // Fetch followed pages
  const loadPages = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/network/pages')
      if (!res.ok) {
        throw new Error('Failed to load followed pages')
      }
      const data = await res.json()
      setPages(Array.isArray(data.pages) ? data.pages : [])
    } catch (err) {
      console.error('Error fetching pages:', err)
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch recommended company for the promoted card
  const loadRecommended = useCallback(async () => {
    try {
      const res = await fetch('/api/network/pages?recommended=true')
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.pages) && data.pages.length > 0) {
          // Prefer a recommended company with a logo, otherwise take the first
          const preferred = data.pages.find((p: RecommendedCompany) => !!p.logo) || data.pages[0]
          setRecommended(preferred)
        }
      }
    } catch (err) {
      console.error('Error fetching recommended company:', err)
    }
  }, [])

  // Fetch current user's profile photo
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!session?.user?.id) return
      try {
        const res = await fetch('/api/profile')
        if (res.ok) {
          const data = await res.json()
          const photo = data.user?.image || data.profile?.photoUrl
          if (photo) {
            setUserProfileImage(photo)
          }
        }
      } catch (err) {
        console.error('Error fetching user profile for promoted card:', err)
      }
    }
    fetchUserProfile()
  }, [session?.user?.id])

  useEffect(() => {
    loadPages()
    loadRecommended()
  }, [loadPages, loadRecommended])

  // Follow / Unfollow handler
  const handleToggleFollow = async (page: FollowedPage) => {
    const isCurrentlyFollowing = page.isFollowing
    const targetId = page.id
    setBusyId(targetId)

    // Optimistic UI update
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== targetId) return p
        return {
          ...p,
          isFollowing: !isCurrentlyFollowing,
          followerCount: isCurrentlyFollowing
            ? Math.max(0, p.followerCount - 1)
            : p.followerCount + 1,
        }
      })
    )

    try {
      const method = isCurrentlyFollowing ? 'DELETE' : 'POST'
      const res = await fetch(`/api/companies/${targetId}/follow`, { method })

      if (!res.ok) {
        // Revert on error
        setPages((prev) =>
          prev.map((p) => {
            if (p.id !== targetId) return p
            return {
              ...p,
              isFollowing: isCurrentlyFollowing,
              followerCount: isCurrentlyFollowing
                ? p.followerCount + 1
                : Math.max(0, p.followerCount - 1),
            }
          })
        )
      }
    } catch (err) {
      console.error('Error toggling page follow:', err)
      // Revert on error
      setPages((prev) =>
        prev.map((p) => {
          if (p.id !== targetId) return p
          return {
            ...p,
            isFollowing: isCurrentlyFollowing,
            followerCount: isCurrentlyFollowing
              ? p.followerCount + 1
              : Math.max(0, p.followerCount - 1),
          }
        })
      )
    } finally {
      setBusyId(null)
    }
  }

  // Handle follow on Promoted card
  const handlePromotedFollow = async () => {
    if (!recommended) return
    setPromotedBusy(true)
    const nextState = !promotedFollowing
    setPromotedFollowing(nextState)

    try {
      const method = nextState ? 'POST' : 'DELETE'
      await fetch(`/api/companies/${recommended.id}/follow`, { method })
    } catch (err) {
      console.error('Error toggling promoted follow:', err)
      setPromotedFollowing(!nextState)
    } finally {
      setPromotedBusy(false)
    }
  }

  // Filtered pages based on search query
  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) return pages
    const q = searchQuery.toLowerCase().trim()
    return pages.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.industry || '').toLowerCase().includes(q) ||
        (p.tagline || '').toLowerCase().includes(q)
    )
  }, [pages, searchQuery])

  // Count of pages actively followed
  const activeFollowedCount = useMemo(() => {
    return pages.filter((p) => p.isFollowing).length
  }, [pages])

  const userName = session?.user?.name || 'Sanwariya Lal'
  const userAvatar = userProfileImage || session?.user?.image || null
  const promotedCompany = recommended?.name || 'Jamco Interiors'
  const promotedLogo = recommended?.logo || null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
      {/* ============================================================== */}
      {/* LEFT COLUMN: FOLLOWED PAGES LIST (~70%)                        */}
      {/* ============================================================== */}
      <section className="lg:col-span-7 min-w-0">
        <div className="rounded-lg border border-gray-200 bg-white shadow-2xs overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                {activeFollowedCount.toLocaleString()} {activeFollowedCount === 1 ? 'page' : 'pages'}
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Organizations, businesses, and communities you follow
              </p>
            </div>

            {/* Quick Search */}
            {pages.length > 5 && (
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search pages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-full border border-gray-300 bg-gray-50 pl-9 pr-3 py-1.5 text-xs text-gray-900 placeholder-gray-400 focus:bg-white focus:border-[#0a66c2] focus:outline-none focus:ring-1 focus:ring-[#0a66c2]"
                />
              </div>
            )}
          </div>

          {/* Loading State */}
          {loading && (
            <div className="py-20 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0a66c2]" />
              <p className="mt-3 text-sm text-gray-500">Loading followed pages...</p>
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="py-16 px-6 text-center">
              <p className="text-sm text-red-600 mb-3">{error}</p>
              <button
                type="button"
                onClick={loadPages}
                className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Try again</span>
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && filteredPages.length === 0 && (
            <div className="py-16 px-6 text-center">
              <div className="mx-auto h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-3">
                <Building2 className="h-8 w-8" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">
                {searchQuery ? 'No matching pages' : 'No followed pages yet'}
              </h3>
              <p className="text-sm text-gray-500 max-w-sm mx-auto mb-5 leading-relaxed">
                {searchQuery
                  ? `No pages matched "${searchQuery}". Try a different keyword.`
                  : "You haven't followed any company or organization pages yet. Discover companies across your industry."}
              </p>
              <Link
                href="/companies/discover"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0a66c2] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#004182] transition shadow-xs"
              >
                <span>Discover pages</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* Followed Pages List - Vertical Rows */}
          {!loading && !error && filteredPages.length > 0 && (
            <div className="divide-y divide-gray-100">
              {filteredPages.map((page) => {
                const isBusy = busyId === page.id
                const isFollowing = page.isFollowing

                return (
                  <div
                    key={page.id}
                    className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-gray-50/60 transition group"
                  >
                    {/* Left: Logo & Details */}
                    <div className="flex items-center gap-3.5 min-w-0">
                      {/* Logo / Profile Image */}
                      <Link
                        href={`/companies/${page.id}`}
                        className="flex-shrink-0"
                      >
                        {page.logo ? (
                          <img
                            src={page.logo}
                            alt={page.name}
                            className="h-12 w-12 sm:h-14 sm:w-14 rounded-md object-cover border border-gray-200 shadow-2xs hover:opacity-90 transition"
                          />
                        ) : (
                          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-md bg-blue-50 border border-gray-200 flex items-center justify-center text-blue-700 font-bold text-sm sm:text-base shadow-2xs hover:opacity-90 transition">
                            {page.name ? page.name.substring(0, 2).toUpperCase() : <Building2 className="h-6 w-6 text-gray-400" />}
                          </div>
                        )}
                      </Link>

                      {/* Name & Follower count */}
                      <div className="min-w-0">
                        <Link
                          href={`/companies/${page.id}`}
                          className="font-bold text-gray-900 text-sm sm:text-base hover:text-[#0a66c2] hover:underline truncate block"
                        >
                          {page.name}
                        </Link>

                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                          {page.followerCount.toLocaleString()} {page.followerCount === 1 ? 'follower' : 'followers'}
                          {page.industry && (
                            <>
                              <span className="mx-1">•</span>
                              <span>{page.industry}</span>
                            </>
                          )}
                        </p>

                        {page.tagline && (
                          <p className="text-xs text-gray-600 line-clamp-1 mt-1 hidden sm:block">
                            {page.tagline}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right: Following Button */}
                    <div className="flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(page)}
                        disabled={isBusy}
                        className={`rounded-full px-4 sm:px-5 py-1 sm:py-1.5 text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                          isFollowing
                            ? 'border border-gray-600 text-gray-700 hover:border-gray-800 hover:bg-gray-100 hover:text-gray-900'
                            : 'border border-[#0a66c2] text-[#0a66c2] hover:bg-blue-50'
                        } disabled:opacity-50`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isFollowing ? (
                          <span>Following</span>
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3" />
                            <span>Follow</span>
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
      </section>

      {/* ============================================================== */}
      {/* RIGHT COLUMN: PROMOTED CARD & FOOTER LINKS (~30%)              */}
      {/* ============================================================== */}
      <aside className="hidden lg:block lg:col-span-3 space-y-4 sticky top-20">
        {/* Promoted Card */}
        <div className="rounded-lg border border-gray-200 bg-white shadow-2xs overflow-hidden text-center">
          {/* Top Banner with Promoted badge */}
          <div className="h-[68px] bg-gradient-to-r from-[#2c2622] via-[#201d1a] to-[#2c2622] relative px-3 py-2 flex justify-between items-start">
            <span className="text-[11px] font-medium text-[#d9c4b1] tracking-wide">
              Design in harmony
            </span>
            <div className="flex items-center gap-1 text-[11px] text-white/90 bg-black/40 px-2 py-0.5 rounded">
              <span>Promoted</span>
              <MoreHorizontal className="h-3 w-3" />
            </div>
          </div>

          {/* Overlapping User Photo and Company Logo */}
          <div className="-mt-7 relative z-10 flex items-center justify-center gap-3.5 px-4">
            {/* User Profile Avatar */}
            <div className="relative h-14 w-14 shrink-0 rounded-full bg-white border-2 border-white shadow-md flex items-center justify-center overflow-hidden">
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={userName}
                  className="h-full w-full object-cover rounded-full"
                />
              ) : (
                <div className="h-full w-full bg-blue-100 text-blue-700 font-bold text-base flex items-center justify-center rounded-full">
                  {userName.substring(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            {/* Company Logo */}
            <div className="relative h-14 w-14 shrink-0 rounded-xl bg-white border-2 border-white shadow-md flex items-center justify-center overflow-hidden p-1.5">
              {promotedLogo ? (
                <img
                  src={promotedLogo}
                  alt={promotedCompany}
                  className="h-full w-full object-contain rounded-lg"
                />
              ) : (
                <div className="h-full w-full rounded-lg bg-black text-white flex items-center justify-center font-bold text-sm">
                  <span className="tracking-tighter">MX</span>
                </div>
              )}
            </div>
          </div>

          {/* Promoted Details */}
          <div className="p-4 pt-3">
            <p className="text-xs sm:text-sm font-semibold text-gray-900 leading-snug">
              {userName}, explore relevant opportunities with {promotedCompany}
            </p>

            <p className="text-xs text-gray-500 mt-1.5">
              Get the latest jobs and industry news
            </p>

            {/* Action Follow Button */}
            <button
              type="button"
              onClick={handlePromotedFollow}
              disabled={promotedBusy}
              className={`mt-4 w-full rounded-full py-1.5 text-sm font-semibold transition flex items-center justify-center gap-1.5 ${
                promotedFollowing
                  ? 'border border-gray-600 text-gray-700 hover:bg-gray-50'
                  : 'border border-[#0a66c2] text-[#0a66c2] hover:bg-blue-50'
              } disabled:opacity-50`}
            >
              {promotedBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : promotedFollowing ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Following</span>
                </>
              ) : (
                <span>Follow</span>
              )}
            </button>
          </div>
        </div>

        {/* Shared Compact Footer */}
        <Footer variant="compact" className="pt-1 pb-4" />
      </aside>
    </div>
  )
}
