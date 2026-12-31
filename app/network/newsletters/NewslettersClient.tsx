'use client'
/* eslint-disable @next/next/no-img-element */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { CreateNewsletterModal } from '@/components/CreateNewsletterModal'
import { Footer } from '@/components/Footer'
import {
  Mail,
  Users,
  Calendar,
  Building2,
  MoreHorizontal,
  Plus,
  Check,
  Copy,
  MessageSquare,
  Loader2,
  Trash2,
  ChevronDown,
} from 'lucide-react'

type SubscribedNewsletter = {
  id: string
  title: string
  description: string
  publisher: string
  topic?: string
  frequency?: string
  subscribers: number
  coverImage: string | null
}

type TrendingNewsletter = {
  id: string
  title: string
  description: string
  publisher: string
  authorImage?: string | null
  coverImage?: string | null
  subscribers: number
}

const DEFAULT_TRENDING_COUNT = 2

export default function NewslettersClient() {
  const router = useRouter()
  const [createOpen,setCreateOpen]=useState(false)

  // State
  const [newsletters, setNewsletters] = useState<SubscribedNewsletter[]>([])
  const [trendingNewsletters, setTrendingNewsletters] = useState<TrendingNewsletter[]>([])
  const [subscribedIds, setSubscribedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [trendingLoading, setTrendingLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Trending newsletters Show more / Show less toggle
  const [showAllTrending, setShowAllTrending] = useState<boolean>(false)

  // Three-dot dropdown menu & share state
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  // Close three-dot menu on click outside or escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenuId(null)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenuId(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  // 1. Fetch real subscribed newsletters from existing backend API
  const loadSubscriptions = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/network/newsletters')
      if (res.ok) {
        const data = await res.json()
        const list: SubscribedNewsletter[] = Array.isArray(data.newsletters) ? data.newsletters : []
        setNewsletters(list)
        setSubscribedIds(new Set(list.map((n) => n.id)))
      }
    } catch (err) {
      console.error('Error loading subscribed newsletters:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  // 2. Fetch real newsletters/articles from existing APIs for trending
  const loadTrending = useCallback(async () => {
    try {
      setTrendingLoading(true)
      const trendingList: TrendingNewsletter[] = []
      const seenIds = new Set<string>()

      // Load published articles from existing /api/articles
      try {
        const resArt = await fetch('/api/articles?limit=10')
        if (resArt.ok) {
          const dataArt = await resArt.json()
          const articles = Array.isArray(dataArt.articles) ? dataArt.articles : []
          for (const art of articles) {
            if (art?.id && !seenIds.has(art.id)) {
              seenIds.add(art.id)
              const subCount = typeof art.subscribers === 'number'
                ? art.subscribers
                : typeof art.subscriberCount === 'number'
                ? art.subscriberCount
                : 0
              trendingList.push({
                id: art.id,
                title: art.title || 'Untitled',
                description: art.content ? art.content.slice(0, 100).trim() + (art.content.length > 100 ? '...' : '') : '',
                publisher: art.author?.name || 'Author',
                authorImage: art.author?.image || null,
                coverImage: art.coverImage || null,
                subscribers: subCount,
              })
            }
          }
        }
      } catch (err) {
        console.error('Error fetching articles for trending:', err)
      }

      // Load newsletters from existing /api/newsletters
      try {
        const resNews = await fetch('/api/newsletters')
        if (resNews.ok) {
          const dataNews = await resNews.json()
          if (Array.isArray(dataNews.newsletters)) {
            for (const item of dataNews.newsletters) {
              if (item?.id && !seenIds.has(item.id)) {
                seenIds.add(item.id)
                trendingList.push({
                  id: item.id,
                  title: item.title || 'Newsletter',
                  description: item.description || item.subject || '',
                  publisher: item.publisher || 'Publisher',
                  authorImage: item.authorImage || null,
                  coverImage: item.coverImage || null,
                  subscribers: typeof item.subscribers === 'number' ? item.subscribers : 0,
                })
              }
            }
          }
        }
      } catch (err) {
        console.error('Error fetching newsletters for trending:', err)
      }

      // QA: new persistent newsletter entries take precedence over the legacy article catalogue.
      const catalogue=await fetch('/api/newsletters/catalog',{cache:'no-store'});if(catalogue.ok){const data=await catalogue.json();trendingList.unshift(...(data.newsletters||[]).filter((n:TrendingNewsletter)=>!seenIds.has(n.id)))}
      setTrendingNewsletters(trendingList)
    } catch (err) {
      console.error('Error loading trending newsletters:', err)
    } finally {
      setTrendingLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSubscriptions()
    void loadTrending()
  }, [loadSubscriptions, loadTrending])

  // Sync subscriber counts between subscriptions and trending if both contain the same item
  useEffect(() => {
    if (newsletters.length === 0 || trendingNewsletters.length === 0) return
    const subsCountMap = new Map(newsletters.map((n) => [n.id, n.subscribers]))
    setTrendingNewsletters((prev) => {
      let changed = false
      const updated = prev.map((tn) => {
        const matchingCount = subsCountMap.get(tn.id)
        if (matchingCount !== undefined && matchingCount !== tn.subscribers) {
          changed = true
          return { ...tn, subscribers: matchingCount }
        }
        return tn
      })
      return changed ? updated : prev
    })
  }, [newsletters])

  // Unified subscribe/unsubscribe handler keeping both sections in sync
  const handleToggleSubscription = async (item: {
    id: string
    title: string
    description?: string
    publisher: string
    coverImage?: string | null
    subscribers?: number
  }) => {
    const isCurrentlySubscribed = subscribedIds.has(item.id)
    setBusyId(item.id)
    try {
      const res = await fetch(`/api/newsletters/${item.id}/subscribe`, {
        method: isCurrentlySubscribed ? 'DELETE' : 'POST',
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)

        if (isCurrentlySubscribed) {
          // --- UNSUBSCRIBE ---
          setSubscribedIds((prev) => {
            const next = new Set(prev)
            next.delete(item.id)
            return next
          })

          // Remove from "Your Subscriptions"
          setNewsletters((prev) => prev.filter((n) => n.id !== item.id))

          // Update count in "Trending Newsletters"
          setTrendingNewsletters((prev) =>
            prev.map((tn) =>
              tn.id === item.id
                ? {
                    ...tn,
                    subscribers: typeof data?.subscribers === 'number'
                      ? data.subscribers
                      : Math.max(0, tn.subscribers - 1),
                  }
                : tn
            )
          )
        } else {
          // --- SUBSCRIBE ---
          setSubscribedIds((prev) => new Set([...prev, item.id]))

          const newSubscriberCount = typeof data?.subscribers === 'number'
            ? data.subscribers
            : (item.subscribers ?? 0) + 1

          // Update count in "Trending Newsletters"
          setTrendingNewsletters((prev) =>
            prev.map((tn) =>
              tn.id === item.id
                ? { ...tn, subscribers: newSubscriberCount }
                : tn
            )
          )

          // Update or Add to "Your Subscriptions" with the exact same count
          setNewsletters((prev) => {
            const exists = prev.some((n) => n.id === item.id)
            if (exists) {
              return prev.map((n) =>
                n.id === item.id
                  ? { ...n, subscribers: newSubscriberCount }
                  : n
              )
            }
            return [
              ...prev,
              {
                id: item.id,
                title: item.title,
                description: item.description || '',
                publisher: item.publisher,
                subscribers: newSubscriberCount,
                coverImage: item.coverImage || null,
              },
            ]
          })
        }
      }
    } catch (err) {
      console.error('Failed to toggle newsletter subscription:', err)
    } finally {
      setBusyId(null)
    }
  }

  // Toggle subscribe/unsubscribe for newsletter rows
  const handleToggleSubscribe = (n: SubscribedNewsletter) => handleToggleSubscription(n)

  // Toggle Subscribe / Unsubscribe on Trending newsletters
  const handleToggleSubscribeTrending = (item: TrendingNewsletter) => handleToggleSubscription(item)

  // Copy newsletter share link
  const handleCopyLink = async (newsletter: SubscribedNewsletter) => {
    if (typeof window === 'undefined') return
    const shareUrl = `${window.location.origin}/network/newsletters#${newsletter.id}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedId(newsletter.id)
      setTimeout(() => {
        setCopiedId(null)
        setActiveMenuId(null)
      }, 1500)
    } catch (err) {
      console.error('Failed to copy link:', err)
    }
  }

  // Send newsletter in a private message
  const handleSendInMessage = (newsletter: SubscribedNewsletter) => {
    setActiveMenuId(null)
    if (typeof window === 'undefined') return
    const shareUrl = `${window.location.origin}/network/newsletters#${newsletter.id}`
    const text = `Check out this newsletter: ${newsletter.title} - ${shareUrl}`
    router.push(`/messaging?newMessage=true&text=${encodeURIComponent(text)}`)
  }

  // Subscriber count summary text
  const summaryText = useMemo(() => {
    if (newsletters.length === 0) return '0 newsletters subscribed'
    return `${newsletters.length} newsletter${newsletters.length === 1 ? '' : 's'} subscribed`
  }, [newsletters.length])

  // Visible trending newsletters: exactly first 2 by default, or all when showAllTrending is true
  const visibleTrending = useMemo(() => {
    if (showAllTrending) return trendingNewsletters
    return trendingNewsletters.slice(0, DEFAULT_TRENDING_COUNT)
  }, [trendingNewsletters, showAllTrending])

  return (
    <div className="space-y-6 sm:space-y-8">
      {createOpen&&<CreateNewsletterModal onClose={()=>setCreateOpen(false)} onCreated={()=>{void loadSubscriptions();void loadTrending()}}/>}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
      {/* ============================================================== */}
      {/* LEFT COLUMN: YOUR SUBSCRIPTIONS (~70%)                         */}
      {/* ============================================================== */}
      <section className="lg:col-span-7 min-w-0">
        <div className="rounded-xl border border-gray-200 bg-white shadow-2xs overflow-visible">
          {/* Card Header */}
          <div className="px-5 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                Your subscriptions
              </h1>
              <p className="text-xs sm:text-sm font-normal text-gray-500 mt-0.5">
                {summaryText}
              </p>
            </div>

            {/* Create Newsletter Button */}
            <button type="button" onClick={()=>setCreateOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0a66c2] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#0a66c2] hover:bg-blue-50 transition shrink-0 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Create newsletter</span>
            </button>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="py-20 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#0a66c2]" />
              <p className="mt-3 text-sm text-gray-500">Loading subscriptions...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && newsletters.length === 0 && (
            <div className="py-16 px-6 text-center">
              <div className="h-14 w-14 sm:h-16 sm:w-16 mx-auto mb-4 rounded-full bg-blue-50 flex items-center justify-center text-[#0a66c2]">
                <Mail className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h2 className="text-base sm:text-lg font-semibold text-gray-900">
                No newsletter subscriptions yet
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                Subscribe to newsletters from posts and publisher pages to manage them here.
              </p>
            </div>
          )}

          {/* All Subscribed Newsletters Vertical List */}
          {!loading && newsletters.length > 0 && (
            <div className="divide-y divide-gray-100">
              {newsletters.map((n) => {
                const isMenuOpen = activeMenuId === n.id
                const isCopied = copiedId === n.id
                const isBusy = busyId === n.id
                const isSubscribed = subscribedIds.has(n.id)

                return (
                  <article
                    key={n.id}
                    className="p-4 sm:p-5 hover:bg-gray-50/70 transition flex items-start gap-3.5 sm:gap-4 relative"
                  >
                    {/* Newsletter Logo / Cover */}
                    <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center">
                      {n.coverImage ? (
                        <img
                          src={n.coverImage}
                          alt={n.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full bg-blue-50 text-[#0a66c2] flex items-center justify-center">
                          <Mail className="h-6 w-6 sm:h-7 sm:w-7 text-[#0a66c2]" />
                        </div>
                      )}
                    </div>

                    {/* Newsletter Information */}
                    <div className="flex-1 min-w-0 pr-1 sm:pr-2">
                      <h2 className="font-bold text-gray-900 text-sm sm:text-base leading-snug hover:text-[#0a66c2] hover:underline cursor-pointer truncate">
                        {n.title}
                      </h2>

                      {n.description && (
                        <p className="text-xs sm:text-sm text-gray-600 line-clamp-2 mt-1 leading-relaxed">
                          {n.description}
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                        {/* Publisher Name with Building Icon */}
                        <span className="flex items-center gap-1 font-medium text-gray-700">
                          <Building2 className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                          <span className="truncate">{n.publisher}</span>
                        </span>

                        <span>•</span>

                        {/* Subscribers Count */}
                        <span className="flex items-center gap-1 text-gray-500">
                          <Users className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                          <span>
                            {n.subscribers.toLocaleString()} {n.subscribers === 1 ? 'subscriber' : 'subscribers'}
                          </span>
                        </span>

                        {/* Frequency if available */}
                        {n.frequency && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-gray-500">
                              <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                              <span>{n.frequency}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Right: Subscribe Button & Three-Dot Menu Button */}
                    <div className="relative shrink-0 flex items-center gap-2">
                      {/* Subscribe / Subscribed Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleSubscribe(n)}
                        disabled={isBusy}
                        className={`rounded-full px-3 sm:px-4 py-1 text-xs font-semibold transition flex items-center gap-1.5 ${
                          isSubscribed
                            ? 'border border-gray-400 text-gray-700 hover:border-gray-600 hover:bg-gray-100 hover:text-gray-900'
                            : 'border border-[#0a66c2] text-[#0a66c2] hover:bg-blue-50'
                        } disabled:opacity-50`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isSubscribed ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Subscribed</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            <span>Subscribe</span>
                          </>
                        )}
                      </button>

                      {/* Three-dot menu */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveMenuId(isMenuOpen ? null : n.id)
                        }}
                        aria-label="Newsletter menu"
                        className="h-8 w-8 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      {/* Dropdown Menu */}
                      {isMenuOpen && (
                        <div
                          ref={menuRef}
                          className="absolute right-0 top-9 z-30 w-56 rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg text-left"
                        >
                          <button
                            type="button"
                            onClick={() => handleSendInMessage(n)}
                            className="w-full px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2.5 transition text-left"
                          >
                            <MessageSquare className="h-4 w-4 text-gray-500 shrink-0" />
                            <span>Send in a private message</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyLink(n)}
                            className="w-full px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2.5 transition text-left"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                <span className="text-emerald-600 font-semibold">Link copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4 text-gray-500 shrink-0" />
                                <span>Copy link to share</span>
                              </>
                            )}
                          </button>

                          <div className="my-1 border-t border-gray-100" />

                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null)
                              handleToggleSubscribe(n)
                            }}
                            disabled={isBusy}
                            className="w-full px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5 transition text-left disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4 text-red-500 shrink-0" />
                            <span>{isBusy ? 'Updating...' : isSubscribed ? 'Unsubscribe' : 'Subscribe'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* ============================================================== */}
      {/* RIGHT COLUMN: TRENDING NEWSLETTERS & FOOTER (~30%)             */}
      {/* ============================================================== */}
      <aside className="lg:col-span-3 space-y-4 w-full">
        {/* Card: Trending Newsletters */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5 shadow-2xs">
          <h2 className="text-sm sm:text-base font-bold text-gray-900 tracking-tight">
            Trending newsletters
          </h2>

          {trendingLoading ? (
            <div className="py-8 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#0a66c2]" />
              <p className="mt-2 text-xs text-gray-400">Loading trending...</p>
            </div>
          ) : trendingNewsletters.length === 0 ? (
            <p className="text-xs text-gray-500 py-4 text-center">
              No trending newsletters available at the moment.
            </p>
          ) : (
            <div>
              <div className="mt-3 divide-y divide-gray-100">
                {visibleTrending.map((tn) => {
                  const isSubbed = subscribedIds.has(tn.id)
                  const isBusy = busyId === tn.id

                  return (
                    <div key={tn.id} className="py-3.5 first:pt-2 last:pb-1 flex items-start gap-3">
                      {/* Newsletter Logo */}
                      <div className="h-11 w-11 shrink-0 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center">
                        {tn.coverImage ? (
                          <img
                            src={tn.coverImage}
                            alt={tn.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full bg-blue-50 text-[#0a66c2] flex items-center justify-center">
                            <Mail className="h-5 w-5 text-[#0a66c2]" />
                          </div>
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-xs sm:text-sm text-gray-900 hover:text-[#0a66c2] hover:underline cursor-pointer truncate">
                          {tn.title}
                        </h3>

                        {tn.description && (
                          <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">
                            {tn.description}
                          </p>
                        )}

                        {/* Publisher / Author */}
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-gray-600">
                          {tn.authorImage && (
                            <img
                              src={tn.authorImage}
                              alt={tn.publisher}
                              className="h-3.5 w-3.5 rounded-full object-cover shrink-0"
                            />
                          )}
                          <span className="truncate">{tn.publisher}</span>
                        </div>

                        {/* Subscriber count */}
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {tn.subscribers.toLocaleString()} {tn.subscribers === 1 ? 'subscriber' : 'subscribers'}
                        </p>

                        {/* Subscribe Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleSubscribeTrending(tn)}
                          disabled={isBusy}
                          className={`mt-2 rounded-full px-3 py-1 text-xs font-semibold transition flex items-center gap-1 ${
                            isSubbed
                              ? 'border border-gray-500 text-gray-700 hover:bg-gray-100'
                              : 'border border-[#0a66c2] text-[#0a66c2] hover:bg-blue-50'
                          } disabled:opacity-50`}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : isSubbed ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Subscribed</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3 w-3" />
                              <span>Subscribe</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Show more / Show less toggle below the first 2 newsletters */}
              {trendingNewsletters.length > DEFAULT_TRENDING_COUNT && (
                <div className="pt-3 text-center border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowAllTrending((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0a66c2] hover:text-[#004182] hover:underline transition"
                  >
                    <span>{showAllTrending ? 'Show less' : 'Show more'}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        showAllTrending ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>

    {/* Full-width Centered Shared Compact Bottom Footer */}
    <Footer variant="compact" className="pt-2 pb-8" />
  </div>
  )
}
