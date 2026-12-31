'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Check, Hash, Plus, Search, Users } from 'lucide-react'

type InterestItem = {
  id: string
  name: string
  category: string
  followers: number
  isFollowing: boolean
}

const FALLBACK_INTERESTS: InterestItem[] = [
  { id: 'fb-ai', name: '#artificialintelligence', category: 'Technology', followers: 3200000, isFollowing: false },
  { id: 'fb-product', name: '#productmanagement', category: 'Business', followers: 1100000, isFollowing: false },
  { id: 'fb-leadership', name: '#leadership', category: 'Career', followers: 2800000, isFollowing: false },
  { id: 'fb-startups', name: '#startups', category: 'Business', followers: 1900000, isFollowing: false },
  { id: 'fb-ux', name: '#uxdesign', category: 'Professional', followers: 980000, isFollowing: false },
  { id: 'fb-data', name: '#datascience', category: 'Technology', followers: 2400000, isFollowing: false },
]

const formatFollowers = (count: number) => {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`
  return `${count}`
}

const toInterestName = (name: string) => `#${name.replace(/^#/, '')}`

const toCategory = (name: string) => {
  const normalized = name.toLowerCase()
  if (normalized.includes('ai') || normalized.includes('data') || normalized.includes('dev')) return 'Technology'
  if (normalized.includes('startup') || normalized.includes('business') || normalized.includes('sales')) return 'Business'
  if (normalized.includes('career') || normalized.includes('leadership') || normalized.includes('hiring')) return 'Career'
  return 'Professional'
}

export default function InterestsClient({ isAuthenticated: propIsAuth }: { isAuthenticated?: boolean } = {}) {
  const router = useRouter()
  const { data: session } = useSession()
  const isAuthenticated = propIsAuth ?? Boolean(session?.user?.id)

  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [interests, setInterests] = useState<InterestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    const loadInterests = async () => {
      try {
        setLoading(true)
        const [trendingRes, followingRes] = await Promise.all([
          fetch('/api/feed/hashtags/trending?limit=40'),
          isAuthenticated ? fetch('/api/follow/my-hashtags?limit=100') : Promise.resolve({ ok: false } as Response),
        ])

        const trendingData = trendingRes.ok ? await trendingRes.json() : []
        const followingData = followingRes.ok ? await followingRes.json() : { data: [] }

        const followingNames = new Set<string>(
          (followingData?.data || []).map((item: { name: string }) => item.name.toLowerCase())
        )

        const fromTrending: InterestItem[] = (Array.isArray(trendingData) ? trendingData : []).map((item: {
          id: string
          name: string
          followerCount?: number
          isFollowing?: boolean
        }) => ({
          id: item.id,
          name: toInterestName(item.name),
          category: toCategory(item.name),
          followers: item.followerCount || 0,
          isFollowing: Boolean(item.isFollowing) || followingNames.has(item.name.toLowerCase()),
        }))

        const missingFollowed = (followingData?.data || [])
          .filter((item: { name: string }) => {
            return !fromTrending.some((interest) => interest.name.toLowerCase() === toInterestName(item.name).toLowerCase())
          })
          .map((item: { id: string; name: string; usageCount?: number }) => ({
            id: item.id,
            name: toInterestName(item.name),
            category: toCategory(item.name),
            followers: item.usageCount || 0,
            isFollowing: true,
          }))

        const resolved = [...fromTrending, ...missingFollowed]
        setInterests(resolved.length > 0 ? resolved : FALLBACK_INTERESTS)
      } catch (error) {
        console.error('Failed to load interests:', error)
        setFeedback('Unable to load interests right now.')
      } finally {
        setLoading(false)
      }
    }

    void loadInterests()
  }, [isAuthenticated])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return interests.filter((item) => {
      const matchesQuery = !normalized
        || item.name.toLowerCase().includes(normalized)
        || item.category.toLowerCase().includes(normalized)
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory
      return matchesQuery && matchesCategory
    })
  }, [activeCategory, interests, query])

  const followingCount = interests.filter((item) => item.isFollowing).length
  const categories = ['All', ...Array.from(new Set(interests.map((item) => item.category))).sort()]

  const toggleFollowing = async (id: string) => {
    if (!isAuthenticated) {
      router.push('/auth/signin?callbackUrl=/network/interests')
      return
    }

    const current = interests.find((item) => item.id === id)
    if (!current) return

    const optimisticNext = !current.isFollowing
    setInterests((existing) => existing.map((item) => (item.id === id ? { ...item, isFollowing: optimisticNext } : item)))

    try {
      const response = await fetch('/api/follow/hashtags', {
        method: optimisticNext ? 'POST' : 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hashtag: current.name }),
      })

      if (response.status === 401) {
        setInterests((existing) => existing.map((item) => (item.id === id ? { ...item, isFollowing: current.isFollowing } : item)))
        router.push('/auth/signin?callbackUrl=/network/interests')
        return
      }

      if (!response.ok) {
        throw new Error('Failed to update follow state')
      }

      setFeedback(optimisticNext ? 'Interest followed.' : 'Interest unfollowed.')
    } catch (error) {
      console.error('Failed to toggle interest follow:', error)
      setInterests((existing) => existing.map((item) => (item.id === id ? { ...item, isFollowing: current.isFollowing } : item)))
      setFeedback('Failed to update interest. Please try again.')
    }

    setTimeout(() => setFeedback(null), 2200)
  }

  return (
    <main className="mx-auto w-full max-w-[1128px] flex-1 px-4 py-6 md:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-medium text-gray-500">My network</p>
          <h1 className="text-3xl font-semibold leading-tight text-gray-900">Interests</h1>
          <p className="mt-2 text-sm text-gray-600">Follow topics to see more of what matters to you.</p>
        </div>
        <Link
          href="/network"
          className="rounded-full border border-gray-400 px-5 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-gray-600 hover:bg-gray-100"
        >
          Back to My Network
        </Link>
      </div>

      <section className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Discover interests</h2>
            <p className="mt-1 text-sm text-gray-600">Explore topics followed by professionals like you.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-sm text-gray-700">
            <Users className="h-4 w-4 text-gray-500" aria-hidden="true" />
            <span><span className="font-semibold">{followingCount}</span> following</span>
          </div>
        </div>

        <div className="border-b border-gray-200 px-5 py-4 sm:px-6">
          <label className="relative block">
            <span className="sr-only">Search interests</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by topic or category"
              className="w-full rounded-md border border-gray-400 bg-white py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-500 focus:border-blue-700 focus:outline-none focus:ring-1 focus:ring-blue-700"
            />
          </label>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1" aria-label="Filter interests by category">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
                className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${activeCategory === category
                    ? 'border-blue-700 bg-blue-700 text-white hover:bg-blue-800'
                    : 'border-gray-400 bg-white text-gray-700 hover:border-gray-700 hover:bg-gray-100'
                  }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {feedback ? (
          <div role="status" className="mx-5 mt-4 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800 sm:mx-6">
            {feedback}
          </div>
        ) : null}

        <div className="px-5 py-5 sm:px-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-semibold text-gray-900">Suggested topics</h3>
            {!loading && <span className="text-sm text-gray-500">{filtered.length} topics</span>}
          </div>
          {loading ? (
            <div className="py-12 text-center text-sm text-gray-600" role="status">
              <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-gray-300 border-t-blue-700" />
              Loading interests...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 px-6 py-12 text-center">
              <Hash className="mx-auto mb-3 h-8 w-8 text-gray-400" aria-hidden="true" />
              <p className="font-medium text-gray-900">No interests found</p>
              <p className="mt-1 text-sm text-gray-600">Try another search or choose a different category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                    <Hash className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-gray-900">{item.name}</p>
                    <p className="mt-1 text-xs text-gray-600">
                      {item.category} <span aria-hidden="true">·</span> {formatFollowers(item.followers)} followers
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void toggleFollowing(item.id)
                    }}
                    aria-label={`${item.isFollowing ? 'Unfollow' : 'Follow'} ${item.name}`}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${item.isFollowing
                        ? 'border-gray-400 bg-white text-gray-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700'
                        : 'border-blue-700 bg-white text-blue-700 hover:border-blue-800 hover:bg-blue-50'
                      }`}
                  >
                    {item.isFollowing ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                    {item.isFollowing ? 'Following' : 'Follow'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
