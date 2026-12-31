'use client'

export const dynamic = 'force-dynamic'

import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { PostCard } from '@/components/PostCard'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { PeopleYouMayKnow } from '@/components/PeopleYouMayKnow'
import { ArrowLeft } from 'lucide-react'

type DetailPost = {
  id: string
  content: string
  createdAt: string
  author: {
    id: string
    name: string | null
    image: string | null
    profile?: {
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
    userId: string
    type: string
  }>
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

export default function PostDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams<{ postId: string }>()
  const [post, setPost] = useState<DetailPost | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      const callbackUrl = params?.postId ? `/feed/${params.postId}` : '/feed'
      router.replace(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`)
      return
    }

    if (status !== 'authenticated') {
      return
    }

    const postId = params?.postId
    if (!postId) return

    void fetchPost(postId)
  }, [params, router, status])

  const fetchPost = async (id: string) => {
    try {
      const res = await fetch(`/api/feed/${id}`)
      if (!res.ok) throw new Error('Post not found')

      const data = await res.json()
      setPost(data as DetailPost)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch post')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F4F2EE]">
      <Header />
      <main className="flex-1 py-4 sm:py-6">
        <div className="mx-auto max-w-[1140px] px-3 sm:px-4 lg:px-6">
          <div className="mb-3">
            <Link
              href="/feed"
              className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-[#0A66C2] hover:bg-white hover:shadow-xs transition"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Feed</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
            {/* Center: Post Card Details */}
            <div className="col-span-1 lg:col-span-8">
              {isLoading ? (
                <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                  <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-[#0A66C2] border-t-transparent" />
                  <p className="mt-3 text-xs text-slate-500">Loading post...</p>
                </div>
              ) : error ? (
                <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
                  <p className="text-sm font-semibold text-red-600 mb-4">{error}</p>
                  <Link href="/feed">
                    <button className="px-4 py-2 bg-[#0A66C2] text-white rounded-lg text-xs font-semibold hover:bg-[#004182] transition">
                      Return to Feed
                    </button>
                  </Link>
                </div>
              ) : post ? (
                <PostCard
                  post={{
                    ...post,
                    createdAt: new Date(post.createdAt),
                    author: {
                      ...post.author,
                      profile: post.author.profile ?? null,
                    },
                  }}
                  currentUserId={session?.user?.id ?? ''}
                  formatTimeAgo={formatTimeAgo}
                  onDelete={() => {
                    router.push('/feed')
                  }}
                />
              ) : null}
            </div>

            {/* Right Sidebar: People You May Know + Footer */}
            <aside className="hidden lg:block lg:col-span-4 space-y-4">
              <PeopleYouMayKnow limit={5} />
              <div className="sticky top-20">
                <Footer variant="sidebar" />
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
