'use client'

// QA remediation: accepted collaborator display.
import { PostCollaborators } from '@/components/PostCollaborators'
import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ThumbsUp, ThumbsDown, MessageSquare, Repeat2, Bookmark, MoreHorizontal, Link2, Flag, EyeOff, Pencil, Trash2, BarChart3 } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { Modal } from '@/components/ui/Modal'
import { createPostNotification } from '@/lib/create-notification'
import {
  enqueueOfflineAction,
  getOfflineActionByClientId,
  subscribeOfflineQueue,
} from '@/lib/offlineActionQueue'

interface FeedPollOption {
  id: string
  optionText: string
  voteCount: number
}

interface FeedPoll {
  id: string
  question: string
  endsAt: string | Date | null
  options: FeedPollOption[]
  userVoteOptionId?: string | null
}

interface FeedMedia {
  url: string | null
  contentType: string | null
}

interface FeedHashtag {
  name: string
}

interface PostComment {
  id: string
  content: string
  createdAt: string
  likeCount?: number
  dislikeCount?: number
  repostCount?: number
  likedByMe?: boolean
  dislikedByMe?: boolean
  repostedByMe?: boolean
  author: {
    id: string
    name: string | null
    image: string | null
  }
  replies?: PostComment[]
}

interface PostCardProps {
  post: {
    id: string
    content: string
    createdAt: Date
    author: {
      id: string
      name: string | null
      image: string | null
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
      shares?: number
    }
    reactions: Array<{
      id: string
      userId: string
      type: string
    }>
    media?: FeedMedia[]
    hashtags?: FeedHashtag[]
    poll?: FeedPoll | null
  }
  currentUserId: string
  formatTimeAgo: (date: Date) => string
  onHide?: (postId: string) => void
  onDelete?: (postId: string) => void
}

const REACTION_OPTIONS = [
  { type: 'LIKE', label: 'Like', emoji: '👍' },
  { type: 'CELEBRATE', label: 'Celebrate', emoji: '🎉' },
  { type: 'SUPPORT', label: 'Support', emoji: '❤️' },
  { type: 'INSIGHTFUL', label: 'Insightful', emoji: '💡' },
  { type: 'CURIOUS', label: 'Curious', emoji: '🤔' },
] as const

// QA remediation (PostCard): accepted collaborator display.
export function PostCard({ post, currentUserId, formatTimeAgo, onHide, onDelete }: PostCardProps) {
  const { data: session } = useSession()
  const [reactionCounts, setReactionCounts] = useState<Record<string, number>>(() => {
    return post.reactions.reduce((acc, reaction) => {
      acc[reaction.type] = (acc[reaction.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)
  })
  const [currentReaction, setCurrentReaction] = useState<string | null>(
    post.reactions.find((r) => r.userId === currentUserId)?.type || null,
  )
  const [commentCount, setCommentCount] = useState(post._count.comments)
  const [shareCount, setShareCount] = useState(post._count.shares ?? 0)
  const [isShared, setIsShared] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showCommentBox, setShowCommentBox] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [isSaved, setIsSaved] = useState(false)
  const [showPostMenu, setShowPostMenu] = useState(false)
  const [showReactionPicker, setShowReactionPicker] = useState(false)
  const [translatedContent, setTranslatedContent] = useState<string | null>(null)
  const [isTranslating, setIsTranslating] = useState(false)
  const [translationError, setTranslationError] = useState(false)
  const [commentQueueActionId, setCommentQueueActionId] = useState<string | null>(null)
  const [commentQueueState, setCommentQueueState] = useState<'queued' | 'retrying' | 'failed' | null>(null)
  const [commentQueueAttempts, setCommentQueueAttempts] = useState(0)
  const [comments, setComments] = useState<PostComment[]>([])
  const [isLoadingComments, setIsLoadingComments] = useState(false)
  const [commentsLoaded, setCommentsLoaded] = useState(false)
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null)
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [commentActionSubmitting, setCommentActionSubmitting] = useState<Record<string, boolean>>({})
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editCommentText, setEditCommentText] = useState('')
  const [isEditingComment, setIsEditingComment] = useState(false)
  const [deleteCommentTargetId, setDeleteCommentTargetId] = useState<string | null>(null)
  const [isDeletingComment, setIsDeletingComment] = useState(false)
  const [showPostDeleteModal, setShowPostDeleteModal] = useState(false)
  const [isDeletingPost, setIsDeletingPost] = useState(false)
  const [poll, setPoll] = useState<FeedPoll | null>(post.poll ?? null)
  const postMenuRef = useRef<HTMLDivElement>(null)
  const reactionPickerRef = useRef<HTMLDivElement>(null)

  const authorJob = post.author.profile?.experiences?.[0]
  const reactionOptions = REACTION_OPTIONS

  const totalReactions = useMemo(() => {
    return Object.values(reactionCounts).reduce((sum, value) => sum + value, 0)
  }, [reactionCounts])

  const currentReactionLabel = useMemo(() => {
    return REACTION_OPTIONS.find((option) => option.type === currentReaction)?.label || 'Like'
  }, [currentReaction])

  const currentReactionEmoji = useMemo(() => {
    return REACTION_OPTIONS.find((option) => option.type === currentReaction)?.emoji || '👍'
  }, [currentReaction])

  useEffect(() => {
    const nextCounts = post.reactions.reduce((acc, reaction) => {
      acc[reaction.type] = (acc[reaction.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    setReactionCounts(nextCounts)
    setCurrentReaction(post.reactions.find((reaction) => reaction.userId === currentUserId)?.type || null)
    setPoll(post.poll ?? null)
  }, [post.id, post.reactions, currentUserId, post.poll])

  const hydrateComment = (comment: PostComment): PostComment => {
    return {
      ...comment,
      likeCount: comment.likeCount ?? 0,
      dislikeCount: comment.dislikeCount ?? 0,
      repostCount: comment.repostCount ?? 0,
      likedByMe: comment.likedByMe ?? false,
      dislikedByMe: comment.dislikedByMe ?? false,
      repostedByMe: comment.repostedByMe ?? false,
      replies: (comment.replies ?? []).map(hydrateComment),
    }
  }

  const updateCommentTree = (
    list: PostComment[],
    commentId: string,
    updater: (comment: PostComment) => PostComment,
  ): PostComment[] => {
    return list.map((item) => {
      if (item.id === commentId) {
        return updater(item)
      }

      if (!item.replies?.length) {
        return item
      }

      return {
        ...item,
        replies: updateCommentTree(item.replies, commentId, updater),
      }
    })
  }

  const findComment = (list: PostComment[], commentId: string): PostComment | undefined => {
    for (const comment of list) {
      if (comment.id === commentId) {
        return comment
      }

      const reply = findComment(comment.replies ?? [], commentId)
      if (reply) {
        return reply
      }
    }
  }

  const removeCommentFromTree = (
    list: PostComment[],
    commentId: string,
  ): { nextList: PostComment[]; removedCount: number } => {
    let removedCount = 0

    const countAllNodes = (node: PostComment): number => {
      let count = 1
      if (node.replies?.length) {
        for (const child of node.replies) {
          count += countAllNodes(child)
        }
      }
      return count
    }

    const filterList = (nodes: PostComment[]): PostComment[] => {
      const result: PostComment[] = []
      for (const node of nodes) {
        if (node.id === commentId) {
          removedCount += countAllNodes(node)
          continue
        }
        if (node.replies?.length) {
          result.push({
            ...node,
            replies: filterList(node.replies),
          })
        } else {
          result.push(node)
        }
      }
      return result
    }

    const nextList = filterList(list)
    return { nextList, removedCount }
  }

  useEffect(() => {
    if (!commentQueueActionId) return

    const applyState = () => {
      const queuedAction = getOfflineActionByClientId(commentQueueActionId)

      if (!queuedAction) {
        setCommentQueueActionId(null)
        setCommentQueueState(null)
        setCommentQueueAttempts(0)
        return
      }

      setCommentQueueState(queuedAction.state)
      setCommentQueueAttempts(queuedAction.attempts)
    }

    applyState()
    return subscribeOfflineQueue(applyState)
  }, [commentQueueActionId])

  useEffect(() => {
    const loadSavedState = async () => {
      try {
        const response = await fetch(`/api/feed/${post.id}/save`)
        if (!response.ok) return
        const data = await response.json()
        setIsSaved(Boolean(data.isSaved))
      } catch {
        // ignore initial saved state failures in card UI
      }
    }

    const loadShareState = async () => {
      try {
        const response = await fetch(`/api/feed/${post.id}/share`)
        if (!response.ok) return
        const data = await response.json()
        setShareCount(data.shareCount || 0)
        setIsShared(Boolean(data.isShared))
      } catch {
        // ignore initial share state failures in card UI
      }
    }

    void loadSavedState()
    void loadShareState()
  }, [post.id])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const clickedOutsideMenu = postMenuRef.current && !postMenuRef.current.contains(event.target as Node)
      const clickedOutsideReactions = reactionPickerRef.current && !reactionPickerRef.current.contains(event.target as Node)
      if (clickedOutsideMenu && clickedOutsideReactions) {
        setShowPostMenu(false)
        setShowReactionPicker(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleTranslate = async () => {
    setTranslationError(false)
    if (translatedContent) {
      setTranslatedContent(null)
      return
    }

    setIsTranslating(true)
    try {
      const preferredLanguage = localStorage.getItem('preferredTranslationLanguage') || 'es'
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: post.content,
          targetLanguage: preferredLanguage,
        }),
      })

      if (!response.ok) throw new Error('Translation request failed')
      const data = await response.json()
      if (typeof data.translatedText !== 'string' || !data.translatedText.trim()) {
        throw new Error('Translation response was empty')
      }
      setTranslatedContent(data.translatedText)
    } catch (error) {
      console.error('Failed to translate post:', error)
      setTranslationError(true)
    } finally {
      setIsTranslating(false)
    }
  }

  const handleReaction = async (type: 'LIKE' | 'CELEBRATE' | 'SUPPORT' | 'INSIGHTFUL' | 'CURIOUS') => {
    if (isSubmitting) return

    setIsSubmitting(true)
    const previousReaction = currentReaction
    const previousCounts = reactionCounts

    const nextReaction = previousReaction === type ? null : type
    setCurrentReaction(nextReaction)

    const optimisticCounts = { ...previousCounts }
    if (previousReaction) {
      optimisticCounts[previousReaction] = Math.max(0, (optimisticCounts[previousReaction] || 0) - 1)
    }
    if (nextReaction) {
      optimisticCounts[nextReaction] = (optimisticCounts[nextReaction] || 0) + 1
    }
    setReactionCounts(optimisticCounts)
    setShowReactionPicker(false)

    try {
      const response = await fetch(`/api/feed/${post.id}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      })

      if (!response.ok) {
        setCurrentReaction(previousReaction)
        setReactionCounts(previousCounts)
      } else {
        const data = await response.json()
        setCurrentReaction(data.reaction?.type || null)
        setReactionCounts(data.reactionCounts || {})

        const addedLike = previousReaction !== 'LIKE' && data.reaction?.type === 'LIKE'
        if (currentUserId !== post.author.id && session?.user?.name) {
          if (addedLike) {
            await createPostNotification(post.author.id, 'NEW_REACTION', {
              actorId: currentUserId,
              actorName: session.user.name,
              actorImage: session.user.image || undefined,
              postId: post.id,
              postPreview: post.content.substring(0, 100),
            })
          }
        }
      }
    } catch (error) {
      setCurrentReaction(previousReaction)
      setReactionCounts(previousCounts)
      console.error('Failed to react to post:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLike = async () => {
    await handleReaction('LIKE')
  }

  const handlePollVote = async (optionId: string) => {
    if (!poll || !session?.user) return

    const previousPoll = poll
    const previousUserVote = poll.userVoteOptionId

    // Optimistic update
    setPoll((prev) => {
      if (!prev) return prev
      const options = prev.options.map((opt) => {
        let voteCount = opt.voteCount
        if (previousUserVote === opt.id) voteCount = Math.max(0, voteCount - 1)
        if (optionId === opt.id) voteCount += 1
        return { ...opt, voteCount }
      })
      return { ...prev, options, userVoteOptionId: optionId }
    })

    try {
      const response = await fetch(`/api/feed/polls/${poll.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionId }),
      })

      if (!response.ok) {
        setPoll(previousPoll)
      } else {
        const data = await response.json()
        setPoll((prev) =>
          prev
            ? { ...prev, userVoteOptionId: data.changed ? optionId : prev.userVoteOptionId }
            : prev,
        )
      }
    } catch (error) {
      setPoll(previousPoll)
      console.error('Failed to vote on poll:', error)
    }
  }

  const handleComment = async () => {
    if (!commentText.trim() || isSubmitting) return

    setIsSubmitting(true)
    const previousCount = commentCount

    // Optimistic update
    setCommentCount(commentCount + 1)
    const tempComment = commentText
    setCommentText('')

    const enqueueComment = () => {
      const clientActionId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      enqueueOfflineAction({
        type: 'create_comment',
        endpoint: `/api/feed/${post.id}/comments`,
        method: 'POST',
        payload: {
          content: tempComment,
          clientActionId,
        },
      })
      setCommentQueueActionId(clientActionId)
      setCommentQueueState('queued')
      setCommentQueueAttempts(0)
      setShowCommentBox(false)
    }

    if (!navigator.onLine) {
      enqueueComment()
      setIsSubmitting(false)
      return
    }

    try {
      const response = await fetch(`/api/feed/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: tempComment }),
      })

      if (!response.ok) {
        // Revert on error
        setCommentCount(previousCount)
        setCommentText(tempComment)
      } else {
        const createdComment = await response.json()
        setComments(prev => {
          const next = [hydrateComment(createdComment as PostComment), ...prev]
          return next
        })
        setCommentsLoaded(true)
        // Send notification when someone comments (only if not the post author)
        if (currentUserId !== post.author.id && session?.user?.name) {
          await createPostNotification(post.author.id, 'NEW_COMMENT', {
            actorId: currentUserId,
            actorName: session.user.name,
            actorImage: session.user.image || undefined,
            postId: post.id,
            postPreview: post.content.substring(0, 100),
            commentText: tempComment.substring(0, 100),
          })
        }
        setShowCommentBox(true)
      }
    } catch (error) {
      const isNetworkError =
        !navigator.onLine ||
        (error instanceof TypeError && /fetch|network/i.test(error.message))

      if (isNetworkError) {
        enqueueComment()
      } else {
        // Revert on non-network error
        setCommentCount(previousCount)
        setCommentText(tempComment)
        console.error('Failed to comment:', error)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleShare = async () => {
    if (isSubmitting) return
    
    setIsSubmitting(true)

    const previousShared = isShared
    const previousShareCount = shareCount
    const nextShared = !isShared
    setIsShared(nextShared)
    setShareCount(Math.max(0, previousShareCount + (nextShared ? 1 : -1)))

    try {
      const response = await fetch(`/api/feed/${post.id}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (response.ok) {
        const data = await response.json()
        setIsShared(Boolean(data.share))
        setShareCount(data.shareCount || 0)
      } else {
        setIsShared(previousShared)
        setShareCount(previousShareCount)
      }
    } catch (error) {
      setIsShared(previousShared)
      setShareCount(previousShareCount)
      console.error('Failed to share post:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSave = async () => {
    if (isSubmitting) return

    setIsSubmitting(true)
    const wasSaved = isSaved

    // Optimistic update
    setIsSaved(!isSaved)

    try {
      const response = await fetch(`/api/feed/${post.id}/save`, {
        method: isSaved ? 'DELETE' : 'POST',
      })

      if (!response.ok) {
        // Revert on error
        setIsSaved(wasSaved)
      }
    } catch (error) {
      // Revert on error
      setIsSaved(wasSaved)
      console.error('Failed to save post:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSaveFromMenu = async () => {
    await handleSave()
    setShowPostMenu(false)
  }

  const handleCopyLink = async () => {
    try {
      const link = `${window.location.origin}/feed/${post.id}`
      await navigator.clipboard.writeText(link)
    } catch (error) {
      console.error('Failed to copy link:', error)
    } finally {
      setShowPostMenu(false)
    }
  }

  const handleReport = async () => {
    const reason = window.prompt('Report reason (spam, harassment, hate_speech, false_information, inappropriate, other):', 'spam')
    if (!reason) {
      setShowPostMenu(false)
      return
    }

    try {
      await fetch(`/api/feed/${post.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim().toLowerCase(), details: 'Reported from feed card' }),
      })
    } catch (error) {
      console.error('Failed to report post:', error)
    } finally {
      setShowPostMenu(false)
    }
  }

  const loadComments = async () => {
    if (isLoadingComments) return

    setIsLoadingComments(true)
    try {
      const response = await fetch(`/api/feed/${post.id}/comments`)
      if (!response.ok) return
      const data = await response.json()
      setComments(Array.isArray(data) ? (data as PostComment[]).map(hydrateComment) : [])
      setCommentsLoaded(true)
    } catch (error) {
      console.error('Failed to load comments:', error)
    } finally {
      setIsLoadingComments(false)
    }
  }

  const openComments = () => {
    setShowCommentBox(true)
    if (!commentsLoaded) {
      void loadComments()
    }
  }

  const toggleComments = () => {
    if (showCommentBox) {
      setShowCommentBox(false)
      return
    }

    openComments()
  }

  const openCommentBox = () => {
    openComments()
  }

  const handleCommentAction = async (commentId: string, action: 'like' | 'dislike' | 'repost') => {
    if (commentActionSubmitting[commentId]) {
      return
    }

    const comment = findComment(comments, commentId)
    if (!comment) {
      return
    }

    let requestMethod: 'POST' | 'DELETE'
    let nextState: Pick<PostComment, 'likeCount' | 'dislikeCount' | 'repostCount' | 'likedByMe' | 'dislikedByMe' | 'repostedByMe'>

    if (action === 'like') {
      const nextLiked = !comment.likedByMe
      requestMethod = nextLiked ? 'POST' : 'DELETE'
      nextState = {
        likeCount: Math.max(0, (comment.likeCount ?? 0) + (nextLiked ? 1 : -1)),
        dislikeCount: Math.max(0, (comment.dislikeCount ?? 0) - (nextLiked && comment.dislikedByMe ? 1 : 0)),
        repostCount: comment.repostCount ?? 0,
        likedByMe: nextLiked,
        dislikedByMe: nextLiked ? false : Boolean(comment.dislikedByMe),
        repostedByMe: Boolean(comment.repostedByMe),
      }
    } else if (action === 'dislike') {
      const nextDisliked = !comment.dislikedByMe
      requestMethod = nextDisliked ? 'POST' : 'DELETE'
      nextState = {
        likeCount: Math.max(0, (comment.likeCount ?? 0) - (nextDisliked && comment.likedByMe ? 1 : 0)),
        dislikeCount: Math.max(0, (comment.dislikeCount ?? 0) + (nextDisliked ? 1 : -1)),
        repostCount: comment.repostCount ?? 0,
        likedByMe: nextDisliked ? false : Boolean(comment.likedByMe),
        dislikedByMe: nextDisliked,
        repostedByMe: Boolean(comment.repostedByMe),
      }
    } else {
      const nextReposted = !comment.repostedByMe
      requestMethod = nextReposted ? 'POST' : 'DELETE'
      nextState = {
        likeCount: comment.likeCount ?? 0,
        dislikeCount: comment.dislikeCount ?? 0,
        repostCount: Math.max(0, (comment.repostCount ?? 0) + (nextReposted ? 1 : -1)),
        likedByMe: Boolean(comment.likedByMe),
        dislikedByMe: Boolean(comment.dislikedByMe),
        repostedByMe: nextReposted,
      }
    }

    setCommentActionSubmitting((prev) => ({ ...prev, [commentId]: true }))

    setComments((prev) =>
      updateCommentTree(prev, commentId, (current) => ({ ...current, ...nextState })),
    )

    const restoreComment = () => {
      setComments((prev) => updateCommentTree(prev, commentId, () => comment))
    }

    try {
      const response = await fetch(`/api/feed/${post.id}/comments/${commentId}/actions`, {
        method: requestMethod,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => null)
        console.error('Failed to update comment action:', errorData?.error || response.statusText)
        restoreComment()
        return
      }

      const serverState = (await response.json()) as {
        likeCount: number
        dislikeCount: number
        repostCount: number
        likedByMe: boolean
        dislikedByMe: boolean
        repostedByMe: boolean
      }

      const normalizedState = {
        likeCount: serverState.likeCount,
        dislikeCount: serverState.dislikeCount,
        repostCount: serverState.repostCount,
        likedByMe: serverState.likedByMe,
        dislikedByMe: serverState.dislikedByMe,
        repostedByMe: serverState.repostedByMe,
      }

      setComments((prev) =>
        updateCommentTree(prev, commentId, (comment) => ({
          ...comment,
          ...normalizedState,
        })),
      )
    } catch (error) {
      restoreComment()
      console.error('Failed to update comment action:', error)
    } finally {
      setCommentActionSubmitting((prev) => ({ ...prev, [commentId]: false }))
    }
  }

  const handleReplyToComment = async (commentId: string) => {
    const content = replyDrafts[commentId]?.trim()
    if (!content || isSubmitting) return

    setCommentActionSubmitting((prev) => ({ ...prev, [commentId]: true }))

    try {
      const response = await fetch(`/api/feed/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, parentId: commentId }),
      })

      if (!response.ok) {
        return
      }

      const reply = hydrateComment((await response.json()) as PostComment)
      setComments((prev) =>
        updateCommentTree(prev, commentId, (comment) => ({
          ...comment,
          replies: [...(comment.replies ?? []), reply],
        })),
      )
      setCommentCount((prev) => prev + 1)
      setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }))
      setActiveReplyId(null)
    } catch (error) {
      console.error('Failed to reply to comment:', error)
    } finally {
      setCommentActionSubmitting((prev) => ({ ...prev, [commentId]: false }))
    }
  }

  const handleStartEditComment = (comment: PostComment) => {
    setEditingCommentId(comment.id)
    setEditCommentText(comment.content)
  }

  const handleCancelEditComment = () => {
    setEditingCommentId(null)
    setEditCommentText('')
  }

  const handleSaveEditComment = async (commentId: string) => {
    const trimmed = editCommentText.trim()
    if (!trimmed || isEditingComment) return

    setIsEditingComment(true)
    try {
      const response = await fetch(`/api/feed/comments/${commentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: trimmed }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        alert(errorData.error || 'Failed to update comment')
        return
      }

      const updatedData = await response.json()
      setComments((prev) =>
        updateCommentTree(prev, commentId, (comment) => ({
          ...comment,
          content: updatedData.content || trimmed,
        })),
      )
      setEditingCommentId(null)
      setEditCommentText('')
    } catch (error) {
      console.error('Failed to edit comment:', error)
      alert('Network error while editing comment')
    } finally {
      setIsEditingComment(false)
    }
  }

  const handleConfirmDeleteComment = async () => {
    if (!deleteCommentTargetId || isDeletingComment) return

    setIsDeletingComment(true)
    const targetId = deleteCommentTargetId
    try {
      const response = await fetch(`/api/feed/comments/${targetId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        alert(errorData.error || 'Failed to delete comment')
        return
      }

      setComments((prev) => {
        const { nextList, removedCount } = removeCommentFromTree(prev, targetId)
        setCommentCount((prevCount) => Math.max(0, prevCount - removedCount))
        return nextList
      })
      setDeleteCommentTargetId(null)
    } catch (error) {
      console.error('Failed to delete comment:', error)
      alert('Network error while deleting comment')
    } finally {
      setIsDeletingComment(false)
    }
  }

  const handleConfirmDeletePost = async () => {
    if (isDeletingPost) return

    setIsDeletingPost(true)
    try {
      const response = await fetch(`/api/feed/${post.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        alert(errorData.error || 'Failed to delete post')
        return
      }

      setShowPostDeleteModal(false)
      setShowPostMenu(false)
      onDelete?.(post.id)
    } catch (error) {
      console.error('Failed to delete post:', error)
      alert('Network error while deleting post')
    } finally {
      setIsDeletingPost(false)
    }
  }

  const renderComment = (comment: PostComment, isReply = false) => {
    const isReplying = activeReplyId === comment.id
    const isEditing = editingCommentId === comment.id
    const isCommentAuthor = Boolean(currentUserId && comment.author?.id === currentUserId)
    const replyText = replyDrafts[comment.id] ?? ''

    return (
      <div key={comment.id} className={`flex gap-2 rounded-lg border border-gray-200 bg-white p-3 ${isReply ? 'ml-8' : ''}`}>
        <Link href={`/profile/${comment.author.id}`} className="relative h-7 w-7 rounded-full flex-shrink-0 overflow-hidden">
          {comment.author.image ? (
            <Image
              src={comment.author.image}
                  unoptimized
              alt={comment.author.name || 'User'}
              fill
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-[10px] font-semibold">
              {comment.author.name?.charAt(0) || 'U'}
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <Link href={`/profile/${comment.author.id}`} className="text-xs font-semibold text-gray-900 hover:underline w-fit block">
              {comment.author.name || 'User'}
            </Link>
            {isCommentAuthor && !isEditing && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStartEditComment(comment)}
                  className="text-gray-400 hover:text-blue-600 p-0.5 rounded transition"
                  title="Edit comment"
                >
                  <Pencil size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteCommentTargetId(comment.id)}
                  className="text-gray-400 hover:text-red-600 p-0.5 rounded transition"
                  title="Delete comment"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </div>

          {isEditing ? (
            <div className="mt-1.5 space-y-2">
              <textarea
                value={editCommentText}
                onChange={(e) => setEditCommentText(e.target.value)}
                placeholder="Edit comment..."
                className="w-full resize-none rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2}
                disabled={isEditingComment}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCancelEditComment}
                  disabled={isEditingComment}
                  className="px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100 rounded transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveEditComment(comment.id)}
                  disabled={!editCommentText.trim() || isEditingComment}
                  className="px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded transition disabled:opacity-50"
                >
                  {isEditingComment ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-700 whitespace-pre-wrap mt-0.5">{comment.content}</p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-1 border-t border-gray-100 pt-1.5 text-xs text-gray-600">
            <button
              type="button"
              onClick={() => handleCommentAction(comment.id, 'like')}
              disabled={Boolean(commentActionSubmitting[comment.id])}
              aria-pressed={Boolean(comment.likedByMe)}
              aria-label={`Like comment (${comment.likeCount ?? 0})`}
              className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-semibold transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 ${comment.likedByMe ? 'text-[#0a66c2]' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <ThumbsUp size={14} strokeWidth={2} />
              <span>Like</span>
              <span className="font-normal text-gray-500">{comment.likeCount ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCommentAction(comment.id, 'dislike')}
              disabled={Boolean(commentActionSubmitting[comment.id])}
              aria-pressed={Boolean(comment.dislikedByMe)}
              aria-label={`Dislike comment (${comment.dislikeCount ?? 0})`}
              className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-semibold transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 ${comment.dislikedByMe ? 'text-[#0a66c2]' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <ThumbsDown size={14} strokeWidth={2} />
              <span>Dislike</span>
              <span className="font-normal text-gray-500">{comment.dislikeCount ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCommentAction(comment.id, 'repost')}
              disabled={Boolean(commentActionSubmitting[comment.id])}
              aria-pressed={Boolean(comment.repostedByMe)}
              aria-label={`Repost comment (${comment.repostCount ?? 0})`}
              className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-semibold transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 ${comment.repostedByMe ? 'text-[#0a66c2]' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <Repeat2 size={14} strokeWidth={2} />
              <span>Repost</span>
              <span className="font-normal text-gray-500">{comment.repostCount ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveReplyId(isReplying ? null : comment.id)}
              aria-expanded={isReplying}
              className="inline-flex items-center gap-1.5 rounded px-2 py-1 font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <MessageSquare size={14} strokeWidth={2} />
              Reply
            </button>
          </div>

          {isReplying && (
            <div className="mt-2 space-y-2">
              <textarea
                value={replyText}
                onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [comment.id]: e.target.value }))}
                placeholder="Write a reply..."
                className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveReplyId(null)
                    setReplyDrafts((prev) => ({ ...prev, [comment.id]: '' }))
                  }}
                  className="px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded-full transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleReplyToComment(comment.id)}
                  disabled={!replyText.trim() || Boolean(commentActionSubmitting[comment.id])}
                  className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {commentActionSubmitting[comment.id] ? 'Replying...' : 'Reply'}
                </button>
              </div>
            </div>
          )}

          {!!comment.replies?.length && (
            <div className="mt-2 space-y-2">
              {comment.replies.map((reply) => renderComment(reply, true))}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm transition hover:shadow-md">
      {/* Post Header */}
      <div className="p-4 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <Link href={`/profile/${post.author.id}`} className="relative h-12 w-12 rounded-full flex-shrink-0 overflow-hidden border border-slate-200">
              {post.author.image ? (
                <Image
                  src={post.author.image}
                  unoptimized
                  alt={post.author.name || 'User'}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#0A66C2] flex items-center justify-center text-white font-semibold text-base">
                  {post.author.name?.charAt(0) || 'U'}
                </div>
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/profile/${post.author.id}`} className="font-semibold text-slate-900 text-sm hover:text-[#0A66C2] hover:underline block w-fit">
                {post.author.name}
              </Link>
              <PostCollaborators postId={post.id} />
              <p className="text-slate-600 text-xs mt-0.5 line-clamp-1">
                {authorJob ? `${authorJob.title} at ${authorJob.company}` : 'MXLinkin member'}
              </p>
              <p className="text-slate-400 text-[11px] mt-0.5 flex items-center gap-1">
                <span>{formatTimeAgo(post.createdAt)}</span>
                <span>•</span>
                <span>🌍</span>
              </p>
            </div>
          </div>
          <div className="relative" ref={postMenuRef}>
            <button
              type="button"
              onClick={() => setShowPostMenu((prev) => !prev)}
              className="rounded-full p-1.5 text-slate-500 transition hover:bg-[#F3F6F8] hover:text-slate-700"
            >
              <MoreHorizontal size={18} />
            </button>

            {showPostMenu && (
              <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
                {currentUserId === post.author.id && (
                  <>
                    <Link
                      href={`/feed/${post.id}/edit`}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 transition"
                      onClick={() => setShowPostMenu(false)}
                    >
                      <Pencil size={14} className="text-gray-500" />
                      Edit post
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPostMenu(false)
                        setShowPostDeleteModal(true)
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 size={14} className="text-red-500" />
                      Delete post
                    </button>
                    <div className="border-t border-gray-100 my-1" />
                  </>
                )}
                <button type="button" onClick={handleSaveFromMenu} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50">
                  <Bookmark size={14} />
                  {isSaved ? 'Unsave' : 'Save'}
                </button>
                <button type="button" onClick={handleCopyLink} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50">
                  <Link2 size={14} />
                  Copy link to post
                </button>
                <button type="button" onClick={handleReport} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50">
                  <Flag size={14} />
                  Report post
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onHide?.(post.id)
                    setShowPostMenu(false)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-gray-50"
                >
                  <EyeOff size={14} />
                  Not interested
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Post Content */}
      <div className="px-4 py-3">
        <div className="mb-2">
          <button
            onClick={handleTranslate}
            disabled={isTranslating}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 disabled:opacity-60"
          >
            {isTranslating
              ? 'Translating...'
              : translatedContent
                ? 'Show original'
                : 'Translate'}
          </button>
          {translationError && (
            <p role="alert" className="mt-1 text-xs text-red-700">Translation unavailable. Please try again.</p>
          )}
        </div>
        <p className="whitespace-pre-wrap text-[15px] leading-6 text-gray-900">
          {translatedContent || post.content}
        </p>

        {poll && poll.options.length > 0 && (
          <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-purple-700">
              <BarChart3 size={14} />
              Poll
            </div>
            <div className="space-y-2">
              {poll.options.map((option) => {
                const totalVotes = poll.options.reduce((sum, opt) => sum + opt.voteCount, 0)
                const percent = totalVotes > 0 ? Math.round((option.voteCount / totalVotes) * 100) : 0
                const isUserVote = poll.userVoteOptionId === option.id

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => void handlePollVote(option.id)}
                    className="relative w-full overflow-hidden rounded-lg border border-gray-300 bg-white px-3 py-2 text-left text-sm transition hover:border-[#0A66C2]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 bg-blue-100 transition-all"
                      style={{ width: `${percent}%` }}
                    />
                    <span className="relative flex items-center justify-between">
                      <span className={`font-medium ${isUserVote ? 'text-[#0A66C2]' : 'text-gray-900'}`}>
                        {option.optionText}
                        {isUserVote && <span className="ml-1.5 text-xs">•</span>}
                      </span>
                      <span className="text-xs text-gray-500">{percent}%</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {poll.options.reduce((sum, opt) => sum + opt.voteCount, 0)} vote
              {poll.options.reduce((sum, opt) => sum + opt.voteCount, 0) !== 1 ? 's' : ''}
              {poll.endsAt && new Date(poll.endsAt) < new Date() ? ' • Poll ended' : ''}
            </p>
          </div>
        )}

        {post.media && post.media.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {post.media.map((m, index) =>
              m.url && (m.contentType || '').startsWith('image/') ? (
                <Image
                  key={m.url || index}
                  src={m.url}
                  alt="Post media"
                  width={600}
                  height={340}
                  className="w-full rounded-lg object-cover"
                />
              ) : m.url && (m.contentType || '').startsWith('video/') ? (
                <video key={m.url || index} src={m.url} controls className="w-full rounded-lg" />
              ) : null,
            )}
          </div>
        )}

        {post.hashtags && post.hashtags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {post.hashtags.map((tag) => (
              <Link
                key={tag.name}
                href={`/feed/hashtag/${tag.name}`}
                className="text-sm font-medium text-[#0A66C2] hover:underline"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Post Engagement Stats */}
      {(totalReactions > 0 || commentCount > 0 || shareCount > 0) && (
        <div className="border-t border-[#E5E7EB]/80 mx-4 py-2 text-xs text-slate-500">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {totalReactions > 0 && (
                <div className="flex items-center gap-1">
                  <span className="text-sm">{currentReactionEmoji}</span>
                  <span className="hover:text-[#0A66C2] hover:underline cursor-pointer font-medium text-slate-600">
                    {totalReactions}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              {commentCount > 0 && (
                <button
                  type="button"
                  onClick={openCommentBox}
                  className="hover:text-[#0A66C2] hover:underline cursor-pointer transition-colors"
                >
                  {commentCount} comment{commentCount !== 1 ? 's' : ''}
                </button>
              )}
              {shareCount > 0 && (
                <span className="hover:text-[#0A66C2] hover:underline cursor-pointer transition-colors">
                  {shareCount} repost{shareCount !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Post Actions */}
      <div className="relative flex items-center justify-between border-t border-[#E5E7EB] px-2 py-1">
        <div
          ref={reactionPickerRef}
          className="relative flex-1"
          onMouseEnter={() => setShowReactionPicker(true)}
          onMouseLeave={() => setShowReactionPicker(false)}
        >
          {showReactionPicker && (
            <div className="absolute left-2 -top-14 z-20 flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2 py-1 shadow-xl animate-in fade-in zoom-in-95 duration-150">
              {reactionOptions.map((option) => (
                <button
                  key={option.type}
                  type="button"
                  onClick={() => void handleReaction(option.type)}
                  className={`h-9 w-9 rounded-full text-lg transition hover:scale-125 hover:bg-slate-100 ${currentReaction === option.type ? 'bg-blue-50' : ''}`}
                  title={option.label}
                >
                  {option.emoji}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={handleLike}
            disabled={isSubmitting}
            className={`w-full rounded-lg py-2 text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1.5 ${
              currentReaction
                ? 'text-[#0A66C2] bg-blue-50/60'
                : 'text-slate-600 hover:bg-[#F3F6F8] hover:text-[#0A66C2]'
            }`}
          >
            <ThumbsUp size={18} className={currentReaction ? 'fill-[#0A66C2] text-[#0A66C2]' : ''} />
            <span className="hidden sm:inline">{currentReactionLabel}</span>
          </button>
        </div>
        <button 
          onClick={toggleComments}
          className="flex-1 rounded-lg py-2 text-xs sm:text-sm font-semibold text-slate-600 transition hover:bg-[#F3F6F8] hover:text-[#0A66C2] flex items-center justify-center gap-1.5"
        >
          <MessageSquare size={18} />
          <span className="hidden sm:inline">Comment</span>
        </button>
        <button 
          onClick={handleShare}
          disabled={isSubmitting}
          className={`flex-1 rounded-lg py-2 text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1.5 ${
            isShared
              ? 'text-[#0A66C2] bg-blue-50/60'
              : 'text-slate-600 hover:bg-[#F3F6F8] hover:text-[#0A66C2]'
          }`}
        >
          <Repeat2 size={18} />
          <span className="hidden sm:inline">{isShared ? 'Reposted' : 'Repost'}</span>
        </button>
        <button 
          onClick={handleSave}
          disabled={isSubmitting}
          className={`flex-1 rounded-lg py-2 text-xs sm:text-sm font-semibold transition flex items-center justify-center gap-1.5 ${
            isSaved 
              ? 'text-[#0A66C2] bg-blue-50/60' 
              : 'text-slate-600 hover:bg-[#F3F6F8] hover:text-[#0A66C2]'
          }`}
        >
          <Bookmark size={18} className={isSaved ? 'fill-[#0A66C2] text-[#0A66C2]' : ''} />
          <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      {/* Comment Box */}
      {showCommentBox && (
        <div className="border-t border-gray-100 bg-gray-50/60 px-4 py-3">
          <div className="flex gap-2">
            <div className="relative h-8 w-8 rounded-full flex-shrink-0 overflow-hidden">
              {session?.user?.image ? (
                <Image
                  src={session.user.image}
                  unoptimized
                  alt={session.user.name || 'You'}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-semibold">
                  {session?.user?.name?.charAt(0) || 'U'}
                </div>
              )}
            </div>
            <div className="flex-1">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2}
              />
              <div className="flex justify-end gap-2 mt-2">
                <button
                  onClick={() => {
                    setShowCommentBox(false)
                    setCommentText('')
                  }}
                  className="px-4 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-200 rounded-full transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleComment}
                  disabled={!commentText.trim() || isSubmitting}
                  className="px-4 py-1.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Post
                </button>
              </div>
              {commentQueueState && (
                <p className={`mt-2 text-xs ${commentQueueState === 'failed' ? 'text-red-600' : 'text-gray-600'}`}>
                  {commentQueueState === 'queued' && 'Comment queued offline'}
                  {commentQueueState === 'retrying' && `Comment retrying (${commentQueueAttempts})`}
                  {commentQueueState === 'failed' && 'Comment failed to sync'}
                </p>
              )}

              {isLoadingComments && (
                <p className="mt-3 text-xs text-gray-500">Loading comments...</p>
              )}

              {!isLoadingComments && comments.length > 0 && (
                <div className="mt-3 space-y-3">
                  {comments.map((comment) => renderComment(comment))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Comment Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteCommentTargetId)}
        onClose={() => setDeleteCommentTargetId(null)}
        title="Delete comment"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">
          Are you sure you want to permanently delete this comment? Any replies to it will also be deleted.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleteCommentTargetId(null)}
            disabled={isDeletingComment}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDeleteComment}
            disabled={isDeletingComment}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition"
          >
            {isDeletingComment ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>

      {/* Delete Post Confirmation Modal */}
      <Modal
        isOpen={showPostDeleteModal}
        onClose={() => setShowPostDeleteModal(false)}
        title="Delete post"
        size="sm"
      >
        <p className="text-sm text-gray-700 mb-4">
          Are you sure you want to delete this post? This action cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowPostDeleteModal(false)}
            disabled={isDeletingPost}
            className="px-3 py-2 text-sm rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDeletePost}
            disabled={isDeletingPost}
            className="px-3 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition"
          >
            {isDeletingPost ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
