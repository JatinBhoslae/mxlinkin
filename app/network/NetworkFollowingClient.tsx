'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Users, Loader2 } from 'lucide-react'
import { Footer } from '@/components/Footer'

interface UserProfile {
  headline?: string | null
  company?: string | null
  location?: string | null
  openToWork?: boolean | null
  experiences?: Array<{
    title?: string | null
    company?: string | null
  }> | null
}

interface FollowUser {
  id: string
  name?: string | null
  image?: string | null
  email?: string | null
  profile?: UserProfile | null
}

interface FollowRecord {
  id: string
  followerId: string
  followeeId: string
  createdAt: string
  follower?: FollowUser | null
  followee?: FollowUser | null
}

interface NetworkUserItem {
  id: string
  name: string
  image?: string | null
  headline: string
  openToWork: boolean
}

interface NetworkFollowingClientProps {
  initialTab?: 'following' | 'followers'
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

export function NetworkFollowingClient({ initialTab = 'following' }: NetworkFollowingClientProps) {
  const router = useRouter()
  const { data: session } = useSession()

  const [activeTab, setActiveTab] = useState<'following' | 'followers'>(initialTab)
  const [followingList, setFollowingList] = useState<NetworkUserItem[]>([])
  const [followersList, setFollowersList] = useState<NetworkUserItem[]>([])
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set())
  const [counts, setCounts] = useState<{ following: number; followers: number }>({
    following: 0,
    followers: 0,
  })
  const [loading, setLoading] = useState(true)
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null)

  // Fetch following or followers data
  const fetchData = useCallback(
    async (tab: 'following' | 'followers') => {
      try {
        setLoading(true)
        const res = await fetch(`/api/network/follow?type=${tab}`)
        if (!res.ok) {
          if (tab === 'following') setFollowingList([])
          else setFollowersList([])
          return
        }

        const data = await res.json()
        const rawFollows: FollowRecord[] = Array.isArray(data.follows)
          ? data.follows
          : Array.isArray(data)
          ? data
          : []

        // Extract user items based on tab
        const mappedUsers: NetworkUserItem[] = rawFollows.map((record) => {
          // When looking at "following", the user we follow is "followee"
          // When looking at "followers", the user following us is "follower"
          const target = tab === 'following' ? record.followee : record.follower
          const profile = target?.profile
          const experience = profile?.experiences?.[0]
          const fallbackHeadline = experience?.title
            ? `${experience.title}${experience.company ? ` at ${experience.company}` : ''}`
            : ''

          return {
            id: target?.id || '',
            name: target?.name || 'MXLinkin Member',
            image: target?.image || null,
            headline:
              profile?.headline ||
              fallbackHeadline ||
              (profile?.company ? `Professional at ${profile.company}` : 'MXLinkin member'),
            openToWork: Boolean(profile?.openToWork),
          }
        })

        if (tab === 'following') {
          setFollowingList(mappedUsers)
        } else {
          setFollowersList(mappedUsers)
        }

        if (Array.isArray(data.myFollowingIds)) {
          setFollowingIds(new Set(data.myFollowingIds))
        } else if (tab === 'following') {
          // All users in following list are followed by definition
          setFollowingIds(new Set(mappedUsers.map((u) => u.id)))
        }

        if (data.counts) {
          setCounts({
            following: data.counts.following ?? mappedUsers.length,
            followers: data.counts.followers ?? (tab === 'followers' ? mappedUsers.length : 0),
          })
        } else {
          setCounts((prev) => ({
            ...prev,
            [tab]: mappedUsers.length,
          }))
        }
      } catch (err) {
        console.error('Failed to load network follow data:', err)
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    void fetchData(activeTab)
  }, [activeTab, fetchData])

  // Handle switching tabs
  const handleTabChange = (tab: 'following' | 'followers') => {
    if (tab === activeTab) return
    setActiveTab(tab)
    // Update browser URL seamlessly without full reload
    window.history.replaceState(null, '', `/network/${tab}`)
  }

  // Follow / Unfollow toggler
  const handleToggleFollow = async (targetUserId: string) => {
    if (!targetUserId || actionInProgressId) return

    const isCurrentlyFollowing =
      activeTab === 'following' ? true : followingIds.has(targetUserId)

    setActionInProgressId(targetUserId)

    try {
      if (isCurrentlyFollowing) {
        // UNFOLLOW
        const res = await fetch(`/api/network/follow?followeeId=${targetUserId}`, {
          method: 'DELETE',
        })

        if (res.ok) {
          // Update following IDs set
          setFollowingIds((prev) => {
            const next = new Set(prev)
            next.delete(targetUserId)
            return next
          })

          // If on Following tab, remove from visible list
          if (activeTab === 'following') {
            setFollowingList((prev) => prev.filter((u) => u.id !== targetUserId))
            setCounts((prev) => ({ ...prev, following: Math.max(0, prev.following - 1) }))
          }
        }
      } else {
        // FOLLOW
        const res = await fetch('/api/network/follow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ followeeId: targetUserId }),
        })

        if (res.ok) {
          setFollowingIds((prev) => {
            const next = new Set(prev)
            next.add(targetUserId)
            return next
          })
          setCounts((prev) => ({ ...prev, following: prev.following + 1 }))
        }
      }
    } catch (err) {
      console.error('Error toggling follow:', err)
    } finally {
      setActionInProgressId(null)
    }
  }

  const currentList = useMemo(() => {
    return activeTab === 'following' ? followingList : followersList
  }, [activeTab, followingList, followersList])

  const currentCount = useMemo(() => {
    return activeTab === 'following' ? counts.following : counts.followers
  }, [activeTab, counts])

  // Heading: "Sanwariya Lal’s Network"
  const networkHeading = useMemo(() => {
    const name = session?.user?.name
    if (!name) return 'My Network'
    return `${name}’s Network`
  }, [session?.user?.name])

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        {/* 1. Header: User's Network Heading */}
        <div className="p-4 sm:p-5 pb-2 sm:pb-3">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {networkHeading}
          </h1>
        </div>

      {/* 2. Tabs: Following & Followers with green underline */}
      <div className="flex items-center gap-6 px-4 sm:px-5 border-b border-slate-200/80">
        <button
          type="button"
          onClick={() => handleTabChange('following')}
          className={`pb-3 text-sm sm:text-base font-semibold transition border-b-2 -mb-[1px] ${
            activeTab === 'following'
              ? 'border-[#057642] text-[#057642]'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Following
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('followers')}
          className={`pb-3 text-sm sm:text-base font-semibold transition border-b-2 -mb-[1px] ${
            activeTab === 'followers'
              ? 'border-[#057642] text-[#057642]'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Followers
        </button>
      </div>

      {/* 3. Subtitle Description below tabs */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/30">
        <p className="text-xs sm:text-sm text-slate-500">
          {activeTab === 'following'
            ? `You are following ${currentCount.toLocaleString()} ${
                currentCount === 1 ? 'person' : 'people'
              } out of your network`
            : `You have ${currentCount.toLocaleString()} ${
                currentCount === 1 ? 'follower' : 'followers'
              }`}
        </p>
      </div>

      {/* 4. Vertical Users List */}
      <div className="divide-y divide-slate-100">
        {loading ? (
          <div className="p-10 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#0A66C2] mb-2" />
            <p className="text-xs text-slate-500">Loading {activeTab}...</p>
          </div>
        ) : currentList.length > 0 ? (
          currentList.map((user) => {
            const isFollowingUser =
              activeTab === 'following' ? true : followingIds.has(user.id)
            const isProcessing = actionInProgressId === user.id

            return (
              <div
                key={user.id}
                className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 hover:bg-slate-50/60 transition-colors"
              >
                {/* Left: Avatar & Info */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  {/* Profile Photo */}
                  <Link
                    href={`/profiles/${user.id}`}
                    className="relative shrink-0 block"
                    aria-label={`View ${user.name}'s profile`}
                  >
                    <div
                      className={`relative h-12 w-12 sm:h-13 sm:w-13 overflow-hidden rounded-full border border-slate-200 bg-slate-100 ${
                        user.openToWork ? 'ring-2 ring-emerald-500 ring-offset-1' : ''
                      }`}
                    >
                      {user.image ? (
                        <Image
                          unoptimized
                          src={user.image}
                          alt={user.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A66C2]/15 to-slate-200 text-xs sm:text-sm font-bold text-slate-700">
                          {getInitials(user.name)}
                        </div>
                      )}
                    </div>
                  </Link>

                  {/* Name and Professional Headline */}
                  <div className="min-w-0 flex-1 pr-2">
                    <Link
                      href={`/profiles/${user.id}`}
                      className="block text-sm sm:text-base font-bold text-slate-900 hover:text-[#0A66C2] hover:underline transition truncate"
                    >
                      {user.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-600 leading-snug line-clamp-2 max-w-xl">
                      {user.headline}
                    </p>
                  </div>
                </div>

                {/* Right: Following / Follow Button */}
                <div className="shrink-0">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleToggleFollow(user.id)}
                    className={`rounded-full px-4 sm:px-5 py-1 text-xs sm:text-sm font-semibold transition disabled:opacity-50 ${
                      isFollowingUser
                        ? 'border border-slate-400 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-600'
                        : 'border border-[#0A66C2] bg-white text-[#0A66C2] hover:bg-[#0A66C2]/10 hover:border-[#004182] hover:text-[#004182]'
                    }`}
                  >
                    {isProcessing ? (
                      <span className="inline-flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Updating...</span>
                      </span>
                    ) : isFollowingUser ? (
                      'Following'
                    ) : (
                      '+ Follow'
                    )}
                  </button>
                </div>
              </div>
            )
          })
        ) : (
          <div className="p-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {activeTab === 'following'
                ? 'You are not following anyone yet'
                : 'You have no followers yet'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto">
              {activeTab === 'following'
                ? 'When you follow colleagues, industry leaders, or creators, their posts will appear here.'
                : 'When other members follow your updates and posts, you will see them here.'}
            </p>
            {activeTab === 'following' && (
              <button
                type="button"
                onClick={() => router.push('/network')}
                className="mt-4 rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Find people to follow
              </button>
            )}
          </div>
        )}
      </div>
    </div>

      {/* 5. Shared Compact LinkedIn-style Footer */}
      <Footer variant="compact" className="pt-2 pb-6" />
    </div>
  )
}
