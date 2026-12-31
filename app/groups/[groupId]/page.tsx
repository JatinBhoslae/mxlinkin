'use client'

export const dynamic = 'force-dynamic'

import { useSession } from 'next-auth/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  Globe,
  Link2,
  Lock,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  Repeat2,
  Send,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react'

interface GroupDetail {
  id: string
  name: string
  description: string | null
  createdAt: string
  owner: {
    id: string
    name: string | null
    image: string | null
  }
  memberCount: number
  pendingCount: number
  postCount: number
  isMember: boolean
  isPending: boolean
  isOwner: boolean
  isAdmin: boolean
  visibility: 'PUBLIC' | 'PRIVATE'
  pendingMembers: Array<{
    id: string
    name: string | null
    email: string | null
    image: string | null
    requestedAt: string
  }>
  members: Array<{
    id: string
    name: string | null
    email: string | null
    image: string | null
  }>
}

interface GroupPost {
  id: string
  content: string
  createdAt: string
  author: {
    id: string
    name: string | null
    image: string | null
    email: string | null
  }
  _count: {
    comments: number
    reactions: number
    shares: number
  }
  reactions: Record<string, number>
  userReaction: string | null
}

interface GroupComment {
  id: string
  content: string
  createdAt: string
  author: {
    id: string
    name: string | null
    image: string | null
    email: string
  }
  replies: GroupComment[]
}

function formatTimeAgo(iso: string): string {
  const date = new Date(iso)
  const now = Date.now()
  const diffMins = Math.floor((now - date.getTime()) / 60000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d`
  return date.toLocaleDateString()
}

function initials(name?: string | null, email?: string | null) {
  const source = (name || email || 'U').trim()
  const chunks = source.split(' ').filter(Boolean)
  if (chunks.length === 1) return chunks[0].slice(0, 2).toUpperCase()
  return `${chunks[0][0] || ''}${chunks[1][0] || ''}`.toUpperCase()
}

function Avatar({
  name,
  email,
  size = 'h-12 w-12',
  textSize = 'text-base',
}: {
  name?: string | null
  email?: string | null
  size?: string
  textSize?: string
}) {
  return (
    <div
      className={`${size} ${textSize} flex flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0a66c2] to-[#004182] font-semibold text-white`}
    >
      {initials(name, email)}
    </div>
  )
}

export default function GroupDetailPage() {
  const params = useParams<{ groupId: string }>()
  const rawGroupId = params?.groupId
  const groupId = Array.isArray(rawGroupId) ? rawGroupId[0] : rawGroupId

  const [group, setGroup] = useState<GroupDetail | null>(null)
  const [posts, setPosts] = useState<GroupPost[]>([])
  const [commentsByPost, setCommentsByPost] = useState<Record<string, GroupComment[]>>({})
  const [loadingGroup, setLoadingGroup] = useState(true)
  const [loadingPosts, setLoadingPosts] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Composer state
  const [draft, setDraft] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)

  // Editing state
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')
  const [openMenuPostId, setOpenMenuPostId] = useState<string | null>(null)

  // Sorting state
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'comments'>('recent')
  const [sortOpen, setSortOpen] = useState(false)

  // Share menu state
  const [shareMenuPostId, setShareMenuPostId] = useState<string | null>(null)
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null)

  // Comment state
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [showComments, setShowComments] = useState<Record<string, boolean>>({})
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [commentEditDraft, setCommentEditDraft] = useState('')

  const { data: session } = useSession()
  const currentUserId = session?.user?.id ?? null

  const canSeeDiscussions = useMemo(() => {
    if (!group) return false
    return group.isOwner || group.isAdmin || group.isMember || group.visibility === 'PUBLIC'
  }, [group])

  const isCommentMine = useCallback(
    (comment: GroupComment) => Boolean(currentUserId && comment.author.id === currentUserId),
    [currentUserId],
  )

  const sortedPosts = useMemo(() => {
    const copy = [...posts]
    if (sortBy === 'popular') {
      copy.sort((a, b) => b._count.reactions - a._count.reactions)
    } else if (sortBy === 'comments') {
      copy.sort((a, b) => b._count.comments - a._count.comments)
    }
    // 'recent' already comes sorted from the API (createdAt desc)
    return copy
  }, [posts, sortBy])

  const loadGroup = useCallback(async () => {
    if (!groupId) return

    setLoadingGroup(true)
    setError(null)

    try {
      const response = await fetch(`/api/groups/${groupId}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load group details')
      }

      const normalized = {
        ...(data as Partial<GroupDetail>),
        pendingMembers: Array.isArray((data as GroupDetail).pendingMembers) ? (data as GroupDetail).pendingMembers : [],
      } as GroupDetail

      setGroup(normalized)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load group details')
    } finally {
      setLoadingGroup(false)
    }
  }, [groupId])

  const loadPosts = useCallback(async () => {
    if (!groupId) return

    setLoadingPosts(true)

    try {
      const response = await fetch(`/api/groups/${groupId}/posts?page=1`)
      const data = await response.json()

      if (!response.ok) {
        if (response.status === 403) {
          setPosts([])
          setCommentsByPost({})
          return
        }
        throw new Error(data.error || 'Failed to load discussions')
      }

      const nextPosts = (Array.isArray(data.posts) ? data.posts : []) as GroupPost[]
      setPosts(nextPosts)

      const commentResults = await Promise.all(
        nextPosts.map(async (post) => {
          try {
            const commentsResponse = await fetch(`/api/feed/${post.id}/comments`)
            if (!commentsResponse.ok) return [post.id, [] as GroupComment[]] as const
            const comments = (await commentsResponse.json()) as GroupComment[]
            return [post.id, comments] as const
          } catch {
            return [post.id, [] as GroupComment[]] as const
          }
        }),
      )

      setCommentsByPost(Object.fromEntries(commentResults))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load discussions')
    } finally {
      setLoadingPosts(false)
    }
  }, [groupId])

  useEffect(() => {
    void loadGroup()
  }, [loadGroup])

  useEffect(() => {
    if (!group) return
    if (!canSeeDiscussions) return
    void loadPosts()
  }, [group, canSeeDiscussions, loadPosts])

  const handleJoin = async () => {
    if (!groupId) return
    setActionLoading('join')
    setError(null)

    try {
      const response = await fetch(`/api/groups/${groupId}/join`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to join group')
      }

      await loadGroup()
      await loadPosts()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join group')
    } finally {
      setActionLoading(null)
    }
  }

  const handleLeave = async () => {
    if (!groupId) return
    setActionLoading('leave')
    setError(null)

    try {
      const response = await fetch(`/api/groups/${groupId}/leave`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to leave group')
      }

      await loadGroup()
      setPosts([])
      setCommentsByPost({})
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to leave group')
    } finally {
      setActionLoading(null)
    }
  }

  // ============ POST CRUD ============
  const handleCreatePost = async () => {
    if (!groupId || !draft.trim()) return
    setActionLoading('create')
    setError(null)

    try {
      const response = await fetch(`/api/groups/${groupId}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: draft }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create post')
      }

      setDraft('')
      setComposerOpen(false)
      await loadGroup()
      await loadPosts()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create post')
    } finally {
      setActionLoading(null)
    }
  }

  const handleUpdatePost = async (postId: string) => {
    if (!editDraft.trim()) return
    setActionLoading(`update-${postId}`)
    setError(null)

    try {
      const response = await fetch(`/api/feed/${postId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editDraft }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update post')
      }

      setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, content: editDraft } : p)))
      setEditingPostId(null)
      setEditDraft('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update post')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeletePost = async (postId: string) => {
    setActionLoading(`delete-${postId}`)
    setError(null)
    setOpenMenuPostId(null)

    try {
      const response = await fetch(`/api/feed/${postId}`, { method: 'DELETE' })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete post')
      }

      setPosts((prev) => prev.filter((p) => p.id !== postId))
      await loadGroup()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete post')
    } finally {
      setActionLoading(null)
    }
  }

  // ============ COMMENT CRUD ============
  const handleUpdateComment = async (postId: string, commentId: string) => {
    if (!commentEditDraft.trim()) return
    setActionLoading(`comment-update-${commentId}`)
    setError(null)

    try {
      const response = await fetch(`/api/feed/comments/${commentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentEditDraft }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update comment')
      }

      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).map((c) =>
          c.id === commentId ? { ...c, content: commentEditDraft } : c,
        ),
      }))
      setEditingCommentId(null)
      setCommentEditDraft('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update comment')
    } finally {
      setActionLoading(null)
    }
  }

  const handleDeleteComment = async (postId: string, commentId: string) => {
    setActionLoading(`comment-delete-${commentId}`)
    setError(null)

    try {
      const response = await fetch(`/api/feed/comments/${commentId}`, { method: 'DELETE' })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete comment')
      }

      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).filter((c) => c.id !== commentId),
      }))
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, _count: { ...p._count, comments: Math.max(0, p._count.comments - 1) } }
            : p,
        ),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete comment')
    } finally {
      setActionLoading(null)
    }
  }

  // ============ SHARES ============
  const handleShare = async (postId: string) => {
    setActionLoading(`share-${postId}`)
    setError(null)

    try {
      const response = await fetch(`/api/feed/${postId}/share`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to share post')
      }

      const shareCount = typeof data.shareCount === 'number' ? data.shareCount : null

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                _count: {
                  ...p._count,
                  shares: shareCount ?? Math.max(0, p._count.shares + 1),
                },
              }
            : p,
        ),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to share post')
    } finally {
      setActionLoading(null)
    }
  }

  const handleCopyShareLink = async (postId: string) => {
    const shareUrl = `${window.location.origin}/post/${postId}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedPostId(postId)
      setTimeout(() => setCopiedPostId(null), 2000)
    } catch {
      setError('Could not copy link to clipboard')
    }
  }

  // ============ REACTIONS ============
  const handleReaction = async (postId: string) => {
    setActionLoading(`react-${postId}`)
    setError(null)

    try {
      const response = await fetch(`/api/feed/${postId}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'LIKE' }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to react')
      }

      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== postId) return post
          const hadReaction = post.userReaction === 'LIKE'
          const newReactions = { ...post.reactions }
          if (hadReaction) {
            newReactions.LIKE = Math.max(0, (newReactions.LIKE || 0) - 1)
          } else {
            newReactions.LIKE = (newReactions.LIKE || 0) + 1
          }
          return {
            ...post,
            reactions: newReactions,
            userReaction: hadReaction ? null : 'LIKE',
            _count: { ...post._count, reactions: hadReaction ? post._count.reactions - 1 : post._count.reactions + 1 },
          }
        }),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to react')
    } finally {
      setActionLoading(null)
    }
  }

  // ============ COMMENTS ============
  const handleAddComment = async (postId: string) => {
    const content = (commentDrafts[postId] || '').trim()
    if (!content) return
    setActionLoading(`comment-${postId}`)
    setError(null)

    try {
      const response = await fetch(`/api/feed/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add comment')
      }

      const newComment = data as GroupComment

      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), newComment],
      }))
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }))
      setShowComments((prev) => ({ ...prev, [postId]: true }))

      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, _count: { ...p._count, comments: p._count.comments + 1 } } : p,
        ),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add comment')
    } finally {
      setActionLoading(null)
    }
  }

  if (loadingGroup) {
    return (
      <main className="mx-auto w-full max-w-[1128px] px-4 pb-10 sm:px-6">
        <div className="mt-6 rounded-lg border border-gray-200 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-[#0a66c2]" />
          <p className="mt-3 text-sm text-gray-600">Loading group...</p>
        </div>
      </main>
    )
  }

  if (!group) {
    return (
      <main className="mx-auto w-full max-w-[1128px] px-4 pb-10 sm:px-6">
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-6 text-red-700">Group not found.</div>
      </main>
    )
  }

  const canManage = group.isOwner || group.isAdmin

  return (
    <main className="mx-auto w-full max-w-[1128px] px-4 pb-10 sm:px-6">
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* LinkedIn-style 3-column group layout */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[190px_minmax(0,1fr)_300px] xl:grid-cols-[225px_minmax(0,1fr)_360px]">
        {/* ===================== LEFT RAIL ===================== */}
        <aside className="hidden lg:block">
          <div className="sticky top-6 space-y-3">
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
              <div className="flex h-32 items-center justify-center rounded-t-lg bg-gradient-to-br from-[#0a66c2] via-[#0e76bd] to-[#004182]">
                <Users className="h-12 w-12 text-white/90" />
              </div>
              <div className="px-3 py-3">
                <h2 className="text-sm font-semibold leading-5 text-gray-900">{group.name}</h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-gray-600">
                  {group.visibility === 'PRIVATE' ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
                  {group.visibility === 'PRIVATE' ? 'Private group' : 'Public group'}
                </p>
                <p className="mt-1 text-xs text-gray-600">· {group.memberCount.toLocaleString()} members</p>

                <div className="mt-3 space-y-2">
                  {canManage ? (
                    <Link
                      href={`/groups/invite?groupId=${groupId}`}
                      className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#0a66c2] px-3 py-1.5 text-sm font-semibold text-[#0a66c2] hover:bg-[#eef3f8]"
                    >
                      <Plus className="h-4 w-4" />
                      Invite
                    </Link>
                  ) : group.isMember ? (
                    <button
                      onClick={handleLeave}
                      disabled={actionLoading === 'leave'}
                      className="w-full rounded-full border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                    >
                      {actionLoading === 'leave' ? 'Leaving...' : 'Left ✓'}
                    </button>
                  ) : group.isPending ? (
                    <button
                      disabled
                      className="w-full rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800"
                    >
                      Pending
                    </button>
                  ) : (
                    <button
                      onClick={handleJoin}
                      disabled={actionLoading === 'join'}
                      className="w-full rounded-full bg-[#0a66c2] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-60"
                    >
                      {actionLoading === 'join'
                        ? 'Joining...'
                        : group.visibility === 'PRIVATE'
                          ? 'Request to join'
                          : 'Join group'}
                    </button>
                  )}

                  {!canManage && group.isMember && (
                    <Link
                      href="/messaging"
                      className="flex w-full items-center justify-center rounded-full border border-[#0a66c2] px-3 py-1.5 text-sm font-semibold text-[#0a66c2] hover:bg-[#eef3f8]"
                    >
                      Message admins
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Members rail card */}
            <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
              <h3 className="text-xs font-semibold text-gray-900">Members of this group</h3>
              <div className="mt-2 flex flex-wrap gap-1">
                {(group.members || []).map((member) => (
                  <Link
                    key={member.id}
                    href={`/profile/${member.id}`}
                    title={member.name || member.email || 'Member'}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#0a66c2] to-[#004182] text-[10px] font-semibold text-white hover:opacity-80"
                  >
                    {initials(member.name, member.email)}
                  </Link>
                ))}
                {(group.members || []).length === 0 && (
                  <p className="text-xs text-gray-500">No members to show yet.</p>
                )}
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {group.memberCount.toLocaleString()} active members
              </p>
            </div>
          </div>
        </aside>

        {/* ===================== MAIN COLUMN ===================== */}
        <section className="min-w-0 space-y-3">
          {/* Composer */}
          {canSeeDiscussions && group.isMember && (
            <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
              <div className="flex items-start gap-3">
                <Avatar name={group.owner.name} size="h-12 w-12" textSize="text-sm" />
                <div className="min-w-0 flex-1">
                  {!composerOpen ? (
                    <button
                      onClick={() => setComposerOpen(true)}
                      className="w-full rounded-full border border-gray-200 px-4 py-2.5 text-left text-sm text-gray-500 hover:bg-gray-50"
                    >
                      Share an article, question, or insight with your group
                    </button>
                  ) : (
                    <>
                      <textarea
                        autoFocus
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Share an article, question, or insight with your group"
                        rows={4}
                        className="w-full resize-none border-0 text-[15px] text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-0"
                      />
                      <div className="mt-2 flex items-center justify-end gap-2 border-t border-gray-100 pt-2">
                        <button
                          onClick={() => {
                            setDraft('')
                            setComposerOpen(false)
                          }}
                          className="rounded-full px-4 py-1.5 text-sm font-semibold text-gray-600 hover:bg-gray-100"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleCreatePost}
                          disabled={!draft.trim() || actionLoading === 'create'}
                          className="rounded-full bg-[#0a66c2] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {actionLoading === 'create' ? 'Posting...' : 'Post'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Sort bar */}
          {canSeeDiscussions && posts.length > 0 && (
            <div className="relative rounded-lg border border-gray-200 bg-white px-4 py-2 shadow-sm">
              <button
                onClick={() => setSortOpen((prev) => !prev)}
                className="flex items-center gap-1 text-xs font-semibold text-gray-700 hover:text-gray-900"
              >
                Sort by{' '}
                {sortBy === 'recent' ? 'most recent' : sortBy === 'popular' ? 'most liked' : 'most commented'}
                <ChevronDown className={`h-4 w-4 text-gray-500 transition ${sortOpen ? 'rotate-180' : ''}`} />
              </button>
              {sortOpen && (
                <div className="absolute left-2 top-10 z-10 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                  {([
                    { key: 'recent', label: 'Most recent' },
                    { key: 'popular', label: 'Most liked' },
                    { key: 'comments', label: 'Most commented' },
                  ] as const).map((option) => (
                    <button
                      key={option.key}
                      onClick={() => {
                        setSortBy(option.key)
                        setSortOpen(false)
                      }}
                      className={`flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 ${
                        sortBy === option.key ? 'font-semibold text-[#0a66c2]' : 'text-gray-700'
                      }`}
                    >
                      {option.label}
                      {sortBy === option.key && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Feed */}
          {!canSeeDiscussions ? (
            <div className="rounded-lg border border-gray-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                <Lock className="h-6 w-6 text-gray-500" />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-gray-900">Join this group to view discussions</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">
                This {group.visibility === 'PRIVATE' ? 'private' : 'public'} group keeps discussion threads available to
                members only.
              </p>
            </div>
          ) : loadingPosts ? (
            <div className="rounded-lg border border-gray-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-gray-300 border-t-[#0a66c2]" />
              <p className="mt-2 text-sm text-gray-600">Loading discussions...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-white p-10 text-center shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900">No discussions yet</h3>
              <p className="mt-2 text-sm text-gray-600">Start the first conversation in this community.</p>
            </div>
          ) : (
            sortedPosts.map((post) => {
              const rootComments = commentsByPost[post.id] || []
              const isEditing = editingPostId === post.id
              const isMenuOpen = openMenuPostId === post.id
              const isLiked = post.userReaction === 'LIKE'

              return (
                <article key={post.id} className="rounded-lg border border-gray-200 bg-white shadow-sm">
                  <div className="px-4 pt-4">
                    <div className="flex items-start gap-2">
                      <Avatar name={post.author.name} email={post.author.email} size="h-12 w-12" textSize="text-sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900 hover:text-[#0a66c2] hover:underline">
                          {post.author.name || post.author.email || 'Member'}
                        </p>
                        <p className="text-xs text-gray-500">{formatTimeAgo(post.createdAt)} · {group.name}</p>
                      </div>
                      {canManage && (
                        <div className="relative">
                          <button
                            onClick={() => setOpenMenuPostId(isMenuOpen ? null : post.id)}
                            className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                            aria-label="Post options"
                          >
                            <MoreHorizontal className="h-5 w-5" />
                          </button>
                          {isMenuOpen && (
                            <div className="absolute right-0 top-9 z-10 w-36 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                              <button
                                onClick={() => {
                                  setEditingPostId(post.id)
                                  setEditDraft(post.content)
                                  setOpenMenuPostId(null)
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                              >
                                <Pencil className="h-4 w-4" />
                                Edit post
                              </button>
                              <button
                                onClick={() => handleDeletePost(post.id)}
                                disabled={actionLoading === `delete-${post.id}`}
                                className="flex w-full items-center gap-2 border-t border-gray-100 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
                              >
                                <Trash2 className="h-4 w-4" />
                                Delete post
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-3">
                        <textarea
                          autoFocus
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          rows={4}
                          className="w-full resize-none rounded-lg border border-gray-300 p-3 text-[15px] text-gray-900 focus:border-[#0a66c2] focus:outline-none"
                        />
                        <div className="mt-2 flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditingPostId(null)
                              setEditDraft('')
                            }}
                            className="rounded-full px-4 py-1.5 text-sm font-semibold text-gray-600 hover:bg-gray-100"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleUpdatePost(post.id)}
                            disabled={!editDraft.trim() || actionLoading === `update-${post.id}`}
                            className="rounded-full bg-[#0a66c2] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-50"
                          >
                            {actionLoading === `update-${post.id}` ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 whitespace-pre-wrap text-[15px] leading-6 text-gray-900">{post.content}</p>
                    )}
                  </div>

                  {/* Reaction/comment counts strip */}
                  {(post._count.reactions > 0 || post._count.comments > 0) && (
                    <div className="mt-3 flex items-center justify-between border-b border-gray-200 px-4 py-2 text-xs text-gray-600">
                      <span className="flex items-center gap-1">
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#0a66c2] text-[9px] text-white">
                          👍
                        </span>
                        {post._count.reactions}
                      </span>
                      <span>
                        {post._count.comments} comments · {post._count.shares}{' '}
                        {post._count.shares === 1 ? 'share' : 'shares'}
                      </span>
                    </div>
                  )}

                  {/* Action bar */}
                  <div className="flex items-stretch px-2 py-1">
                    <button
                      onClick={() => handleReaction(post.id)}
                      disabled={actionLoading === `react-${post.id}`}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-2 text-sm font-semibold hover:bg-gray-100 disabled:opacity-60 ${
                        isLiked ? 'text-[#0a66c2]' : 'text-gray-600'
                      }`}
                    >
                      <ThumbsUp className="h-4 w-4" />
                      {isLiked ? 'Liked' : 'Like'}
                    </button>
                    <button
                      onClick={() => setShowComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Comment
                    </button>
                    <div className="relative flex flex-1">
                      <button
                        onClick={() => handleShare(post.id)}
                        disabled={actionLoading === `share-${post.id}`}
                        title="Repost to your feed"
                        className="flex flex-1 items-center justify-center gap-1.5 rounded px-2 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-60"
                      >
                        <Repeat2 className="h-4 w-4" />
                        {copiedPostId === post.id ? 'Link copied' : 'Repost'}
                      </button>
                      <button
                        onClick={() => setShareMenuPostId(shareMenuPostId === post.id ? null : post.id)}
                        title="Send to..."
                        aria-label="More share options"
                        className="flex items-center rounded px-1.5 text-gray-600 hover:bg-gray-100"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                      {shareMenuPostId === post.id && (
                        <div className="absolute right-0 top-10 z-10 w-48 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                          <button
                            onClick={() => {
                              handleShare(post.id)
                              setShareMenuPostId(null)
                            }}
                            disabled={actionLoading === `share-${post.id}`}
                            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                          >
                            <Repeat2 className="h-4 w-4" />
                            Repost to feed
                          </button>
                          <button
                            onClick={() => {
                              handleCopyShareLink(post.id)
                              setShareMenuPostId(null)
                            }}
                            className="flex w-full items-center gap-2 border-t border-gray-100 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                          >
                            <Link2 className="h-4 w-4" />
                            {copiedPostId === post.id ? 'Link copied!' : 'Copy link to post'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Comment composer */}
                  {showComments[post.id] && (
                    <div className="flex items-start gap-2 border-t border-gray-200 px-4 py-3">
                      <Avatar name={group.owner.name} size="h-8 w-8" textSize="text-[10px]" />
                      <div className="flex flex-1 items-center gap-2 rounded-full border border-gray-300 px-3 py-1.5 focus-within:border-[#0a66c2]">
                        <input
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleAddComment(post.id)
                            }
                          }}
                          placeholder="Add a comment..."
                          className="w-full border-0 text-sm text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-0"
                        />
                        <button
                          onClick={() => handleAddComment(post.id)}
                          disabled={!(commentDrafts[post.id] || '').trim() || actionLoading === `comment-${post.id}`}
                          className="text-[#0a66c2] disabled:text-gray-400"
                          aria-label="Send comment"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Comments */}
                  {rootComments.length > 0 && (
                    <div className="space-y-4 border-t border-gray-200 px-4 py-3">
                      {rootComments.slice(0, 2).map((comment) => {
                        const isEditingComment = editingCommentId === comment.id
                        const isMine = isCommentMine(comment)

                        return (
                          <div key={comment.id} className="flex items-start gap-2">
                            <Avatar
                              name={comment.author.name}
                              email={comment.author.email}
                              size="h-8 w-8"
                              textSize="text-[10px]"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="rounded-2xl bg-gray-100 px-3.5 py-2.5">
                                {isEditingComment ? (
                                  <>
                                    <textarea
                                      autoFocus
                                      value={commentEditDraft}
                                      onChange={(e) => setCommentEditDraft(e.target.value)}
                                      rows={2}
                                      className="w-full resize-none rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900 focus:border-[#0a66c2] focus:outline-none"
                                    />
                                    <div className="mt-2 flex items-center justify-end gap-2">
                                      <button
                                        onClick={() => {
                                          setEditingCommentId(null)
                                          setCommentEditDraft('')
                                        }}
                                        className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        onClick={() => handleUpdateComment(post.id, comment.id)}
                                        disabled={
                                          !commentEditDraft.trim() ||
                                          actionLoading === `comment-update-${comment.id}`
                                        }
                                        className="rounded-full bg-[#0a66c2] px-3.5 py-1 text-xs font-semibold text-white hover:bg-[#004182] disabled:cursor-not-allowed disabled:opacity-50"
                                      >
                                        {actionLoading === `comment-update-${comment.id}`
                                          ? 'Saving...'
                                          : 'Save'}
                                      </button>
                                    </div>
                                  </>
                                ) : (
                                  <>
                                    <p className="text-xs font-semibold text-gray-900">
                                      {comment.author.name || comment.author.email}
                                      <span className="ml-2 font-normal text-gray-500">
                                        {formatTimeAgo(comment.createdAt)}
                                      </span>
                                    </p>
                                    <p className="mt-0.5 whitespace-pre-wrap text-sm leading-5 text-gray-700">
                                      {comment.content}
                                    </p>
                                  </>
                                )}
                              </div>

                              {/* Inline Edit / Delete actions (own comments) */}
                              {isMine && !isEditingComment && (
                                <div className="mt-1 flex items-center gap-3 pl-2 text-[11px] font-semibold text-gray-500">
                                  <button
                                    onClick={() => {
                                      setEditingCommentId(comment.id)
                                      setCommentEditDraft(comment.content)
                                    }}
                                    className="inline-flex items-center gap-1 hover:text-[#0a66c2] hover:underline"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Edit
                                  </button>
                                  <span className="text-gray-300">|</span>
                                  <button
                                    onClick={() => handleDeleteComment(post.id, comment.id)}
                                    disabled={actionLoading === `comment-delete-${comment.id}`}
                                    className="inline-flex items-center gap-1 hover:text-red-600 hover:underline disabled:opacity-60"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    {actionLoading === `comment-delete-${comment.id}`
                                      ? 'Deleting...'
                                      : 'Delete'}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                      {rootComments.length > 2 && (
                        <button className="text-xs font-medium text-[#0a66c2] hover:underline">
                          Load more comments ({rootComments.length - 2})
                        </button>
                      )}
                    </div>
                  )}
                </article>
              )
            })
          )}
        </section>

        {/* ===================== RIGHT RAIL ===================== */}
        <aside className="space-y-3">
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="text-base font-semibold text-gray-900">About this group</h3>
            <p className="mt-2 text-sm leading-6 text-gray-700">
              {group.description || 'No group description provided yet.'}
            </p>

            <div className="mt-4 space-y-3 border-t border-gray-100 pt-3 text-sm">
              <div className="flex items-start gap-2">
                {group.visibility === 'PRIVATE' ? (
                  <Lock className="mt-0.5 h-4 w-4 text-gray-500" />
                ) : (
                  <Globe className="mt-0.5 h-4 w-4 text-gray-500" />
                )}
                <div>
                  <p className="font-semibold text-gray-900">
                    {group.visibility === 'PRIVATE' ? 'Private' : 'Public'} group
                  </p>
                  <p className="text-xs text-gray-600">
                    {group.visibility === 'PRIVATE'
                      ? 'Anyone can find this group, but membership requests require approval.'
                      : 'Anyone can find this group and see discussions.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Users className="mt-0.5 h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-semibold text-gray-900">{group.memberCount.toLocaleString()} members</p>
                  <p className="text-xs text-gray-600">
                    {group.postCount.toLocaleString()} discussions shared by the community.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-semibold text-gray-900">Created {new Date(group.createdAt).toLocaleDateString()}</p>
                  <p className="text-xs text-gray-600">Owned by {group.owner.name || 'Group owner'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Owner / management */}
          {canManage && group.pendingCount > 0 && (
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <h3 className="text-sm font-semibold text-gray-900">Pending requests ({group.pendingCount})</h3>
              <div className="mt-3 space-y-2">
                {(group.pendingMembers || []).map((member) => (
                  <div key={member.id} className="flex items-center gap-2 rounded-lg border border-gray-200 p-2">
                    <Avatar name={member.name} email={member.email} size="h-8 w-8" textSize="text-[10px]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-gray-900">
                        {member.name || member.email || 'Member'}
                      </p>
                      <p className="text-[10px] text-gray-500">Requested {formatTimeAgo(member.requestedAt)}</p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Pending
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900">Community policies</h3>
            <ul className="mt-3 space-y-2 text-xs text-gray-700">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-gray-400" />
                Be respectful and keep contributions relevant to this group&apos;s topic.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-gray-400" />
                No spam, repetitive promotions, or low-context links.
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-gray-400" />
                Share practical insights and support thread-based discussion.
              </li>
            </ul>
          </div>

          {/* Mobile join buttons (visible when left rail is hidden) */}
          <div className="lg:hidden">
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              {group.isMember ? (
                <button
                  onClick={handleLeave}
                  disabled={actionLoading === 'leave'}
                  className="w-full rounded-full border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                >
                  {actionLoading === 'leave' ? 'Leaving...' : 'Leave group'}
                </button>
              ) : group.isPending ? (
                <button
                  disabled
                  className="w-full rounded-full border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800"
                >
                  Request pending
                </button>
              ) : (
                <button
                  onClick={handleJoin}
                  disabled={actionLoading === 'join'}
                  className="w-full rounded-full bg-[#0a66c2] px-3 py-2 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-60"
                >
                  {actionLoading === 'join' ? 'Joining...' : group.visibility === 'PRIVATE' ? 'Request to join' : 'Join group'}
                </button>
              )}
              {canManage && (
                <Link
                  href={`/groups/invite?groupId=${groupId}`}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-[#0a66c2] px-3 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-[#eef3f8]"
                >
                  <Plus className="h-4 w-4" />
                  Invite members
                </Link>
              )}
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}