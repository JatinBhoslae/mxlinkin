'use client'
/* eslint-disable @next/next/no-img-element */

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Heart, MessageCircle, Share2, ArrowLeft, Users, Workflow } from 'lucide-react'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

type WorkflowState = 'DRAFT' | 'UNDER_REVIEW' | 'READY_TO_PUBLISH' | 'PUBLISHED'

interface Contributor {
  id: string
  name?: string | null
  image?: string | null
  email?: string | null
}

interface Article {
  id: string
  authorId: string
  title: string
  content: string
  author: {
    name: string
    image?: string | null
  }
  createdAt: string
  likes?: number
  comments?: number
  collaboration?: {
    workflowState: WorkflowState
    contributors: Contributor[]
  }
}

interface ArticleComment {
  id: string
  content: string
  createdAt: string
  author: {
    id: string
    name?: string | null
    image?: string | null
  }
}

interface CommentActionState {
  liked: boolean
  reposted: boolean
  likeCount: number
  repostCount: number
  feedback: string | null
}

export default function ArticleDetailPage() {
  const { data: session } = useSession()
  const params = useParams() || {}
  const articleId = params?.id as string | undefined
  const [article, setArticle] = useState<Article | null>(null)
  const [loading, setLoading] = useState(true)
  const [translatedContent, setTranslatedContent] = useState<string | null>(null)
  const [isTranslating, setIsTranslating] = useState(false)
  const [translationError, setTranslationError] = useState(false)
  const [updatingWorkflow, setUpdatingWorkflow] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [comments, setComments] = useState<ArticleComment[]>([])
  const [isLoadingComments, setIsLoadingComments] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [commentFeedback, setCommentFeedback] = useState<string | null>(null)
  const [shareFeedback, setShareFeedback] = useState<string | null>(null)
  const [commentActions, setCommentActions] = useState<Record<string, CommentActionState>>({})
  const commentsSectionRef = useRef<HTMLDivElement | null>(null)
  const commentInputRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    const fetchArticle = async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/articles/${articleId}`)
        const data = await res.json()
        setArticle(data)
        setLikeCount(data?.likes ?? 0)
      } catch (error) {
        console.error('Failed to fetch article:', error)
      } finally {
        setLoading(false)
      }
    }

    if (articleId) {
      void fetchArticle()
    }
  }, [articleId])

  useEffect(() => {
    const fetchComments = async () => {
      if (!articleId) return

      try {
        setIsLoadingComments(true)
        const response = await fetch(`/api/articles/${articleId}/comments`)
        if (!response.ok) {
          throw new Error('Failed to load comments')
        }

        const data = await response.json()
        const nextComments = Array.isArray(data.comments) ? data.comments : []
        setComments(nextComments)
        setCommentActions((current) => {
          const next = { ...current }
          for (const comment of nextComments) {
            if (!next[comment.id]) {
              next[comment.id] = {
                liked: false,
                reposted: false,
                likeCount: 0,
                repostCount: 0,
                feedback: null,
              }
            }
          }
          return next
        })
      } catch (error) {
        console.error('Failed to fetch comments:', error)
      } finally {
        setIsLoadingComments(false)
      }
    }

    void fetchComments()
  }, [articleId])

  const handleWorkflowUpdate = async (workflowState: WorkflowState) => {
    if (!article) return

    try {
      setUpdatingWorkflow(true)
      const response = await fetch(`/api/articles/${article.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflowState,
          isDraft: workflowState !== 'PUBLISHED'
        })
      })

      if (!response.ok) {
        throw new Error('Failed to update workflow state')
      }

      const updated = await response.json()
      setArticle((current) => (current ? { ...current, ...updated } : current))
    } catch (error) {
      console.error('Failed to update workflow:', error)
    } finally {
      setUpdatingWorkflow(false)
    }
  }

  const handleLike = () => {
    setIsLiked((previous) => {
      const next = !previous
      setLikeCount((count) => Math.max(0, count + (next ? 1 : -1)))
      return next
    })
  }

  const handleShare = async () => {
    const articleUrl = typeof window !== 'undefined' ? window.location.href : ''

    if (navigator.share) {
      try {
        await navigator.share({
          title: article?.title,
          url: articleUrl,
        })
        setShareFeedback('Shared successfully.')
        setTimeout(() => setShareFeedback(null), 2000)
        return
      } catch {
        // Fallback to copy behavior below when native share is unavailable/cancelled.
      }
    }

    if (!articleUrl) return

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(articleUrl)
        setShareFeedback('Link copied to clipboard.')
      } else {
        window.prompt('Copy this link:', articleUrl)
        setShareFeedback('Copy the link from the prompt.')
      }
    } catch {
      window.prompt('Copy this link:', articleUrl)
      setShareFeedback('Copy the link from the prompt.')
    }

    setTimeout(() => setShareFeedback(null), 2500)
  }

  const handleCommentSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!articleId || !commentText.trim()) {
      return
    }

    if (!session?.user?.id) {
      setCommentFeedback('Please sign in to comment.')
      setTimeout(() => setCommentFeedback(null), 2500)
      return
    }

    try {
      setIsSubmittingComment(true)
      setCommentFeedback(null)

      const response = await fetch(`/api/articles/${articleId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: commentText.trim() })
      })

      if (!response.ok) {
        throw new Error('Failed to add comment')
      }

      const createdComment = await response.json()
      setComments((current) => [createdComment, ...current])
      setCommentActions((current) => ({
        ...current,
        [createdComment.id]: {
          liked: false,
          reposted: false,
          likeCount: 0,
          repostCount: 0,
          feedback: null,
        },
      }))
      setCommentText('')
      setCommentFeedback('Comment posted.')
      setTimeout(() => setCommentFeedback(null), 2000)
      setArticle((current) => {
        if (!current) return current
        const currentCount = typeof current.comments === 'number' ? current.comments : 0
        return { ...current, comments: currentCount + 1 }
      })
    } catch (error) {
      console.error('Failed to submit comment:', error)
      setCommentFeedback('Unable to post comment right now.')
      setTimeout(() => setCommentFeedback(null), 2500)
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const getCommentActionState = (commentId: string): CommentActionState => {
    return (
      commentActions[commentId] || {
        liked: false,
        reposted: false,
        likeCount: 0,
        repostCount: 0,
        feedback: null,
      }
    )
  }

  const setCommentActionState = (
    commentId: string,
    updater: (current: CommentActionState) => CommentActionState
  ) => {
    setCommentActions((current) => {
      const previous =
        current[commentId] || {
          liked: false,
          reposted: false,
          likeCount: 0,
          repostCount: 0,
          feedback: null,
        }

      return {
        ...current,
        [commentId]: updater(previous),
      }
    })
  }

  const clearCommentFeedbackLater = (commentId: string, delay = 2500) => {
    setTimeout(() => {
      setCommentActionState(commentId, (current) => ({ ...current, feedback: null }))
    }, delay)
  }

  const handleCommentLike = async (commentId: string) => {
    if (!session?.user?.id) {
      setCommentActionState(commentId, (current) => ({ ...current, feedback: 'Sign in to react.' }))
      clearCommentFeedbackLater(commentId)
      return
    }

    const previous = getCommentActionState(commentId)
    const nextLiked = !previous.liked
    const optimistic: CommentActionState = {
      ...previous,
      liked: nextLiked,
      likeCount: Math.max(0, previous.likeCount + (nextLiked ? 1 : -1)),
      feedback: nextLiked ? 'Liked comment.' : 'Like removed.',
    }

    setCommentActionState(commentId, () => optimistic)
    clearCommentFeedbackLater(commentId)

    if (!nextLiked) {
      return
    }

    try {
      const response = await fetch(`/api/articles/${articleId}/comments/${commentId}/like`, {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error('Failed to sync like')
      }
    } catch (error) {
      console.error('Failed to like comment:', error)
      setCommentActionState(commentId, () => ({
        ...previous,
        feedback: 'Unable to like comment right now.',
      }))
      clearCommentFeedbackLater(commentId)
    }
  }

  const handleCommentRepost = (commentId: string) => {
    if (!session?.user?.id) {
      setCommentActionState(commentId, (current) => ({ ...current, feedback: 'Sign in to repost.' }))
      clearCommentFeedbackLater(commentId)
      return
    }

    setCommentActionState(commentId, (current) => {
      const nextReposted = !current.reposted
      return {
        ...current,
        reposted: nextReposted,
        repostCount: Math.max(0, current.repostCount + (nextReposted ? 1 : -1)),
        feedback: nextReposted ? 'Reposted comment.' : 'Repost removed.',
      }
    })
    clearCommentFeedbackLater(commentId)
  }

  const handleCommentShare = async (commentId: string) => {
    const targetUrl = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#article-comment-${commentId}`
      : ''

    if (!targetUrl) return

    try {
      if (navigator.share) {
        try {
          await navigator.share({
            title: article?.title,
            url: targetUrl,
          })
          setCommentActionState(commentId, (current) => ({ ...current, feedback: 'Comment shared.' }))
          clearCommentFeedbackLater(commentId)
          return
        } catch {
          // Fallback to clipboard below
        }
      }

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(targetUrl)
        setCommentActionState(commentId, (current) => ({ ...current, feedback: 'Comment link copied.' }))
      } else {
        window.prompt('Copy this comment link:', targetUrl)
        setCommentActionState(commentId, (current) => ({ ...current, feedback: 'Copy the comment link from prompt.' }))
      }
    } catch {
      window.prompt('Copy this comment link:', targetUrl)
      setCommentActionState(commentId, (current) => ({ ...current, feedback: 'Copy the comment link from prompt.' }))
    }

    clearCommentFeedbackLater(commentId)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
        <Header />
        <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
          <main className="min-w-0 max-w-4xl mx-auto">
            <div className="flex items-center justify-center min-h-[320px]">
              <p className="text-gray-500">Loading article...</p>
            </div>
          </main>
        </div>
        <Footer />
      </div>
    )
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
        <Header />
        <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
          <main className="min-w-0 max-w-4xl mx-auto">
            <Link href="/articles" className="flex items-center gap-2 text-blue-600 hover:underline mb-8">
              <ArrowLeft size={20} />
              Back to articles
            </Link>
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <p className="text-gray-500">Article not found</p>
            </div>
          </main>
        </div>
        <Footer />
      </div>
    )
  }

  const isAuthor = session?.user?.id === article.authorId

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
        body: JSON.stringify({ text: article.content, targetLanguage: preferredLanguage })
      })

      if (!response.ok) throw new Error('Translation request failed')
      const data = await response.json()
      if (typeof data.translatedText !== 'string' || !data.translatedText.trim()) {
        throw new Error('Translation response was empty')
      }
      setTranslatedContent(data.translatedText)
    } catch (error) {
      console.error('Failed to translate article:', error)
      setTranslationError(true)
    } finally {
      setIsTranslating(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        <main className="min-w-0 max-w-4xl mx-auto">
          <Link href="/articles" className="flex items-center gap-2 text-blue-600 hover:underline mb-8">
            <ArrowLeft size={20} />
            Back to articles
          </Link>

          <article className="bg-white rounded-lg border border-gray-200 p-6 sm:p-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">{article.title}</h1>

          <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-200">
            {article.author.image ? (
              <img
                src={article.author.image}
                alt={article.author.name}
                className="w-12 h-12 rounded-full"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gray-200" />
            )}
            <div>
              <p className="font-medium text-gray-900">{article.author.name}</p>
              <p className="text-sm text-gray-600">
                {new Date(article.createdAt).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
          </div>

          {article.collaboration ? (
            <div className="mb-6 rounded-lg border border-indigo-200 bg-indigo-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-indigo-800 font-medium">
                  <Workflow size={16} />
                  Workflow: {article.collaboration.workflowState}
                </div>
                {isAuthor ? (
                  <div className="flex flex-wrap gap-2">
                    {(['UNDER_REVIEW', 'READY_TO_PUBLISH', 'PUBLISHED'] as WorkflowState[]).map((state) => (
                      <button
                        key={state}
                        type="button"
                        onClick={() => handleWorkflowUpdate(state)}
                        disabled={updatingWorkflow || article.collaboration?.workflowState === state}
                        className="px-2.5 py-1 text-xs rounded border border-indigo-300 text-indigo-700 bg-white disabled:opacity-60"
                      >
                        {state}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              {article.collaboration.contributors.length > 0 ? (
                <div>
                  <p className="text-xs text-indigo-700 mb-2 flex items-center gap-1">
                    <Users size={14} />
                    Contributors
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {article.collaboration.contributors.map((contributor) => (
                      <span
                        key={contributor.id}
                        className="px-2.5 py-1 rounded-full text-xs bg-white border border-indigo-200 text-indigo-700"
                      >
                        {contributor.name || contributor.email || contributor.id}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="prose max-w-none mb-8">
            <div className="mb-4">
              <button
                onClick={handleTranslate}
                disabled={isTranslating}
                className="text-sm font-semibold text-blue-700 hover:text-blue-800 disabled:opacity-60"
              >
                {isTranslating
                  ? 'Translating...'
                  : translatedContent
                    ? 'Show original'
                    : 'Translate article'}
              </button>
              {translationError && (
                <p role="alert" className="mt-1 text-xs text-red-700">Translation unavailable. Please try again.</p>
              )}
            </div>
            {(translatedContent || article.content).split('\n').map((paragraph, index) => (
              <p key={index} className="text-gray-700 mb-4 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="flex items-center gap-6 pt-8 border-t border-gray-200 text-gray-600">
            <button
              onClick={handleLike}
              aria-label="Like"
              className={`flex items-center gap-2 transition ${isLiked ? 'text-red-600' : 'hover:text-red-600'}`}
            >
              <Heart size={20} className={isLiked ? 'fill-current' : ''} />
              <span>{likeCount}</span>
            </button>
            <button
              onClick={() => {
                commentsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                setTimeout(() => commentInputRef.current?.focus(), 250)
              }}
              aria-label="Comment"
              className="flex items-center gap-2 hover:text-blue-600 transition"
            >
              <MessageCircle size={20} />
              <span>{typeof article.comments === 'number' ? article.comments : comments.length}</span>
            </button>
            <button onClick={handleShare} aria-label="Share" className="flex items-center gap-2 hover:text-blue-600 transition">
              <Share2 size={20} />
            </button>
          </div>

          {shareFeedback ? (
            <p className="mt-3 text-sm text-blue-700">{shareFeedback}</p>
          ) : null}

          <div ref={commentsSectionRef} className="mt-8 border-t border-gray-200 pt-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Comments</h2>

            <form onSubmit={handleCommentSubmit} className="mb-5 space-y-3">
              <textarea
                ref={commentInputRef}
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder={session?.user?.id ? 'Add a comment...' : 'Sign in to add a comment'}
                rows={3}
                disabled={!session?.user?.id || isSubmittingComment}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-500 focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 disabled:text-gray-500"
              />

              <div className="flex items-center justify-between gap-3">
                {commentFeedback ? <p className="text-sm text-blue-700">{commentFeedback}</p> : <span />}
                <button
                  type="submit"
                  disabled={!session?.user?.id || isSubmittingComment || !commentText.trim()}
                  className="rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmittingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
            </form>

            {isLoadingComments ? (
              <p className="text-sm text-gray-500">Loading comments...</p>
            ) : comments.length === 0 ? (
              <p className="text-sm text-gray-500">No comments yet.</p>
            ) : (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div id={`article-comment-${comment.id}`} key={comment.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                    <div className="mb-1 flex items-center gap-2 text-xs text-gray-600">
                      <span className="font-medium text-gray-800">{comment.author?.name || 'Anonymous'}</span>
                      <span>•</span>
                      <span>{new Date(comment.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-gray-800 whitespace-pre-wrap">{comment.content}</p>

                    {(() => {
                      const state = getCommentActionState(comment.id)
                      return (
                        <>
                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
                            <button
                              type="button"
                              onClick={() => handleCommentLike(comment.id)}
                              className={`rounded-full px-3 py-1 border ${state.liked ? 'border-red-300 bg-red-50 text-red-700' : 'border-gray-300 bg-white hover:bg-gray-100'}`}
                            >
                              Like ({state.likeCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCommentRepost(comment.id)}
                              className={`rounded-full px-3 py-1 border ${state.reposted ? 'border-green-300 bg-green-50 text-green-700' : 'border-gray-300 bg-white hover:bg-gray-100'}`}
                            >
                              Repost ({state.repostCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCommentShare(comment.id)}
                              className="rounded-full px-3 py-1 border border-gray-300 bg-white hover:bg-gray-100"
                            >
                              Share
                            </button>
                          </div>
                          {state.feedback ? (
                            <p className="mt-2 text-xs text-blue-700">{state.feedback}</p>
                          ) : null}
                        </>
                      )
                    })()}
                  </div>
                ))}
              </div>
            )}
          </div>
            </article>
          </main>
        </div>
        <Footer />
      </div>
    )
}
