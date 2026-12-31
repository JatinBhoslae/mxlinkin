'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useProfileImages } from '@/contexts/ProfileImagesContext'
import { PostCard } from '@/components/PostCard'
import { CreatePostTrigger } from '@/components/CreatePostTrigger'
import { RecommendedForYou, RecommendedCandidate } from '@/components/RecommendedForYou'
import { AlertCircle, ChevronDown, Loader2 } from 'lucide-react'

interface Post {
  id: string
  content: string
  createdAt: string
  poll?: {
    id: string
    question: string
    endsAt: string | null
    options: Array<{
      id: string
      optionText: string
      voteCount: number
    }>
    userVoteOptionId?: string | null
  } | null
  author: {
    id: string
    name: string | null
    image: string | null
    email: string | null
    profile: {
      experiences?: Array<{
        title: string
        company: string
        isCurrent: boolean
      }>
    } | null
  }
  _count: {
    reactions: number
    comments: number
    shares: number
  }
  reactions: Array<{
    id: string
    type: string
    userId: string
  }>
  hashtags: Array<{
    name: string
  }>
  media: Array<{
    url: string | null
    contentType: string | null
  }>
  userReaction?: string | null
}

interface FeedResponse {
  posts: Post[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

function formatTimeAgo(date: Date): string {
  const now = new Date()
  const diffInMs = now.getTime() - date.getTime()
  const diffInMins = Math.floor(diffInMs / 60000)
  const diffInHours = Math.floor(diffInMins / 60)
  const diffInDays = Math.floor(diffInHours / 24)

  if (diffInMins < 1) return 'Just now'
  if (diffInMins < 60) return `${diffInMins}m`
  if (diffInHours < 24) return `${diffInHours}h`
  if (diffInDays < 7) return `${diffInDays}d`
  if (diffInDays < 30) return `${Math.floor(diffInDays / 7)}w`
  return `${Math.floor(diffInDays / 30)}mo`
}

interface FeedClientProps {
  initialPosts: Post[]
  currentUserId: string
  currentUserImage?: string | null
  currentUserName?: string | null
  recommendedCandidates?: RecommendedCandidate[]
}

export default function FeedClient({
  initialPosts,
  currentUserId,
  currentUserImage,
  currentUserName,
  recommendedCandidates = [],
}: FeedClientProps) {
  const { getPhotoUrl } = useProfileImages()
  const [posts, setPosts] = useState<Post[]>(initialPosts)
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'for-you' | 'network'>('for-you')
  const [sort, setSort] = useState<'recent' | 'top'>('top')
  const [hiddenPostIds, setHiddenPostIds] = useState<Set<string>>(new Set())
  const observerTarget = useRef<HTMLDivElement>(null)
  const hasInitialized = useRef(false)

  const fetchFeedPage = useCallback(async (nextPage: number, replace: boolean) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/feed?tab=${tab}&sort=${sort}&page=${nextPage}`, { cache: 'no-store' })

      if (!response.ok) throw new Error('Failed to load posts')

      const data: FeedResponse = await response.json()
      if (replace) {
        setPosts(data.posts)
      } else {
        setPosts((prev) => [...prev, ...data.posts])
      }

      setPage(nextPage)
      setHasMore(nextPage < data.pagination.pages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load posts')
      if (replace) {
        setPosts([])
      }
      setHasMore(false)
    } finally {
      setIsLoading(false)
    }
  }, [sort, tab])

  const loadMorePosts = useCallback(async () => {
    if (isLoading || !hasMore) return

    const nextPage = page + 1
    await fetchFeedPage(nextPage, false)
  }, [fetchFeedPage, hasMore, isLoading, page])

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          void loadMorePosts()
        }
      },
      { threshold: 0.1 },
    )

    if (observerTarget.current) {
      observer.observe(observerTarget.current)
    }

    return () => observer.disconnect()
  }, [loadMorePosts, hasMore, isLoading])

  const handlePostCreated = (newPost: Record<string, unknown> | Post) => {
    const p = newPost as Partial<Post>
    setPosts((prev) => [
      {
        id: p.id ?? `local-${Date.now()}`,
        content: p.content ?? '',
        createdAt: p.createdAt ?? new Date().toISOString(),
        author: {
          id: currentUserId,
          name: currentUserName ?? null,
          image: currentUserImage ?? null,
          email: null,
          profile: null,
        },
        _count: {
          reactions: p._count?.reactions ?? 0,
          comments: p._count?.comments ?? 0,
          shares: p._count?.shares ?? 0,
        },
        reactions: p.reactions ?? [],
        hashtags: p.hashtags ?? [],
        media: p.media ?? [],
        poll: p.poll ?? null,
        userReaction: null,
      } as Post,
      ...prev,
    ])
  }

  const handleTabChange = (newTab: 'for-you' | 'network') => {
    if (newTab !== tab) {
      setPosts([])
      setPage(1)
      setHasMore(true)
      setIsLoading(true)
      setTab(newTab)
    }
  }

  const handleSortChange = (newSort: 'recent' | 'top') => {
    if (newSort !== sort) {
      setPosts([])
      setPage(1)
      setHasMore(true)
      setIsLoading(true)
      setSort(newSort)
    }
  }

  const handleHidePost = (postId: string) => {
    setHiddenPostIds((prev) => {
      const next = new Set(prev)
      next.add(postId)
      return next
    })
  }

  const handleDeletePost = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId))
  }

  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true
      return
    }

    void fetchFeedPage(1, true)
  }, [fetchFeedPage, sort, tab])

  const visiblePosts = posts.filter((post) => !hiddenPostIds.has(post.id))

  return (
    <div className="space-y-4">
      {/* Main feed tabs */}
      <div
        role="tablist"
        aria-label="Choose your feed"
        className="flex h-[42px] items-stretch overflow-hidden rounded-[10px] border border-[#dedede] bg-white px-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'for-you'}
          onClick={() => handleTabChange('for-you')}
          className={`relative min-w-[80px] px-1 text-center text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0a66c2] ${
            tab === 'for-you'
              ? 'font-semibold text-[#191919]'
              : 'font-medium text-[#666666] hover:text-[#191919]'
          }`}
        >
          For you
          <span
            className={`absolute bottom-0 left-0 right-0 h-[3px] ${
              tab === 'for-you' ? 'bg-[#0a66c2]' : 'bg-transparent'
            }`}
          />
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'network'}
          onClick={() => handleTabChange('network')}
          className={`relative min-w-[80px] px-1 text-center text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0a66c2] ${
            tab === 'network'
              ? 'font-semibold text-[#191919]'
              : 'font-medium text-[#666666] hover:text-[#191919]'
          }`}
        >
          Network
          <span
            className={`absolute bottom-0 left-0 right-0 h-[3px] ${
              tab === 'network' ? 'bg-[#0a66c2]' : 'bg-transparent'
            }`}
          />
        </button>
      </div>

      {/* Post composer */}
        <CreatePostTrigger
          userImage={currentUserId ? getPhotoUrl(currentUserId, currentUserImage) : currentUserImage}
          userName={currentUserName}
          onPostCreated={handlePostCreated}
          
        />
     

      {/* Feed sorting */}
      <div className="flex items-center justify-end gap-1.5 px-1 pt-1">
        <div aria-hidden="true" className="mr-2 h-px flex-1 bg-[#dedede]" />
        <label htmlFor="feed-sort" className="shrink-0 text-xs text-[#666666]">
          Sort by:
        </label>
        <div className="relative inline-flex shrink-0 items-center">
          <select
            id="feed-sort"
            value={sort}
            onChange={(event) => handleSortChange(event.target.value as 'recent' | 'top')}
            className="cursor-pointer appearance-none rounded-sm bg-transparent py-1 pl-0.5 pr-5 text-xs font-semibold text-[#526477] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0a66c2]"
          >
            <option value="recent">Recent</option>
            <option value="top">Top</option>
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-0 h-3.5 w-3.5 text-[#666666]"
          />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold text-red-900 text-sm">Error</h3>
            <p className="text-red-700 text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* 4. Recommended for You Cards */}
      {tab === 'for-you' && recommendedCandidates && recommendedCandidates.length > 0 && (
        <RecommendedForYou candidates={recommendedCandidates} />
      )}

      {/* 5. Feed Posts */}
      {visiblePosts.length === 0 && !isLoading ? (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800 mb-1">
            No posts to display
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {tab === 'network'
              ? 'Connect with colleagues and industry leaders to see their posts in your Network feed.'
              : 'We’ll surface posts based on your interests and activity. Share something to get the conversation started.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={{
                ...post,
                createdAt: new Date(post.createdAt),
              }}
              currentUserId={currentUserId}
              formatTimeAgo={formatTimeAgo}
              onHide={handleHidePost}
              onDelete={handleDeletePost}
            />
          ))}
        </div>
      )}

      {/* Infinite Scroll Trigger */}
      <div ref={observerTarget} className="mt-4">
        {isLoading && (
          <div className="flex justify-center py-6">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Loader2 className="animate-spin text-[#0A66C2]" size={18} />
              <span>Loading more posts...</span>
            </div>
          </div>
        )}

        {!hasMore && posts.length > 0 && (
          <div className="py-6 text-center">
            <p className="text-xs text-slate-400">
              You&apos;re all caught up with the latest posts.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
