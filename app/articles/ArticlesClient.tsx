'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Heart, MessageCircle, Share2, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { Modal } from '@/components/ui/Modal'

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

interface Article {
  id: string
  authorId: string
  title: string
  content: string
  coverImage?: string | null
  tags?: string[] | null
  viewCount: number
  publishedAt: string
  createdAt: string
  author: {
    id: string
    name: string
    image?: string | null
    headline?: string | null
  }
  commentCount: number
  reactionCount: number
  collaboration?: {
    workflowState: 'DRAFT' | 'UNDER_REVIEW' | 'READY_TO_PUBLISH' | 'PUBLISHED'
    contributors: Array<{
      id: string
      name?: string | null
      image?: string | null
    }>
  }
}

export function ArticlesClient() {
  const { data: session } = useSession()
  const router = useRouter()
  const [articles, setArticles] = useState<Article[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [pendingDeleteArticleId, setPendingDeleteArticleId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    content: ''
  })

  // Like, Comment, and Share states per article
  const [likedArticles, setLikedArticles] = useState<Record<string, boolean>>({})
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({})
  const [articleComments, setArticleComments] = useState<Record<string, ArticleComment[]>>({})
  const [loadingComments, setLoadingComments] = useState<Record<string, boolean>>({})
  const [commentTexts, setCommentTexts] = useState<Record<string, string>>({})
  const [submittingComment, setSubmittingComment] = useState<Record<string, boolean>>({})
  const [commentFeedback, setCommentFeedback] = useState<Record<string, string | null>>({})
  const [shareFeedback, setShareFeedback] = useState<Record<string, string | null>>({})
  const [commentActions, setCommentActions] = useState<Record<string, CommentActionState>>({})
  const checkedArticleLikes = useRef<Set<string>>(new Set())

  useEffect(() => {
    fetchArticles()
  }, [])

  // Check initial like status for loaded articles if user is authenticated
  useEffect(() => {
    if (!session?.user?.id || articles.length === 0) return

    const unchecked = articles.filter((a) => !checkedArticleLikes.current.has(a.id))
    if (unchecked.length === 0) return

    unchecked.forEach((a) => checkedArticleLikes.current.add(a.id))

    unchecked.forEach(async (article) => {
      try {
        const res = await fetch(`/api/articles/${article.id}/is-liked`)
        if (res.ok) {
          const data = await res.json()
          if (data.isLiked) {
            setLikedArticles((prev) => ({ ...prev, [article.id]: true }))
          }
        }
      } catch {
        // ignore network error
      }
    })
  }, [session?.user?.id, articles])

  const fetchArticles = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/articles')
      const data = await res.json()
      setArticles(data.articles || [])
    } catch (error) {
      console.error('Failed to fetch articles:', error)
    } finally {
      setLoading(false)
    }
  }

  // Like / Unlike handler
  const handleLike = async (articleId: string) => {
    const isCurrentlyLiked = !!likedArticles[articleId]
    const nextLiked = !isCurrentlyLiked

    // Optimistic UI update
    setLikedArticles((prev) => ({ ...prev, [articleId]: nextLiked }))
    setArticles((prev) =>
      prev.map((a) => {
        if (a.id === articleId) {
          const currentCount = a.reactionCount || 0
          return {
            ...a,
            reactionCount: Math.max(0, currentCount + (nextLiked ? 1 : -1))
          }
        }
        return a
      })
    )

    if (session?.user?.id) {
      try {
        const endpoint = nextLiked
          ? `/api/articles/${articleId}/like`
          : `/api/articles/${articleId}/unlike`
        const res = await fetch(endpoint, { method: 'POST' })
        if (!res.ok) {
          throw new Error('Failed to update like')
        }
      } catch (err) {
        console.error('Failed to update like:', err)
        // Revert on failure
        setLikedArticles((prev) => ({ ...prev, [articleId]: isCurrentlyLiked }))
        setArticles((prev) =>
          prev.map((a) => {
            if (a.id === articleId) {
              const currentCount = a.reactionCount || 0
              return {
                ...a,
                reactionCount: Math.max(0, currentCount + (isCurrentlyLiked ? 1 : -1))
              }
            }
            return a
          })
        )
      }
    }
  }

  // Share handler
  const handleShare = async (article: Article) => {
    const articleUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/articles/${article.id}`
      : ''

    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          url: articleUrl,
        })
        setShareFeedback((prev) => ({ ...prev, [article.id]: 'Shared successfully.' }))
        setTimeout(() => setShareFeedback((prev) => ({ ...prev, [article.id]: null })), 2000)
        return
      } catch {
        // Fallback to clipboard
      }
    }

    if (!articleUrl) return

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(articleUrl)
        setShareFeedback((prev) => ({ ...prev, [article.id]: 'Link copied to clipboard.' }))
      } else {
        window.prompt('Copy this link:', articleUrl)
        setShareFeedback((prev) => ({ ...prev, [article.id]: 'Copy the link from the prompt.' }))
      }
    } catch {
      window.prompt('Copy this link:', articleUrl)
      setShareFeedback((prev) => ({ ...prev, [article.id]: 'Copy the link from the prompt.' }))
    }

    setTimeout(() => setShareFeedback((prev) => ({ ...prev, [article.id]: null })), 2500)
  }

  // Toggle comments section & fetch comments if not yet loaded
  const handleToggleComments = async (articleId: string) => {
    const isCurrentlyOpen = !!openComments[articleId]
    const nextOpen = !isCurrentlyOpen
    setOpenComments((prev) => ({ ...prev, [articleId]: nextOpen }))

    if (nextOpen && !articleComments[articleId]) {
      try {
        setLoadingComments((prev) => ({ ...prev, [articleId]: true }))
        const res = await fetch(`/api/articles/${articleId}/comments`)
        if (res.ok) {
          const data = await res.json()
          const nextComments = Array.isArray(data.comments) ? data.comments : []
          setArticleComments((prev) => ({ ...prev, [articleId]: nextComments }))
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
        }
      } catch (err) {
        console.error('Failed to load comments:', err)
      } finally {
        setLoadingComments((prev) => ({ ...prev, [articleId]: false }))
      }
    }
  }

  // Submit comment handler
  const handleCommentSubmit = async (e: React.FormEvent, articleId: string) => {
    e.preventDefault()
    const text = (commentTexts[articleId] || '').trim()
    if (!articleId || !text) return

    if (!session?.user?.id) {
      setCommentFeedback((prev) => ({ ...prev, [articleId]: 'Please sign in to comment.' }))
      setTimeout(() => setCommentFeedback((prev) => ({ ...prev, [articleId]: null })), 2500)
      return
    }

    try {
      setSubmittingComment((prev) => ({ ...prev, [articleId]: true }))
      setCommentFeedback((prev) => ({ ...prev, [articleId]: null }))

      const response = await fetch(`/api/articles/${articleId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text })
      })

      if (!response.ok) {
        throw new Error('Failed to add comment')
      }

      const createdComment = await response.json()
      setArticleComments((prev) => ({
        ...prev,
        [articleId]: [createdComment, ...(prev[articleId] || [])]
      }))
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
      setCommentTexts((prev) => ({ ...prev, [articleId]: '' }))
      setCommentFeedback((prev) => ({ ...prev, [articleId]: 'Comment posted.' }))
      setTimeout(() => setCommentFeedback((prev) => ({ ...prev, [articleId]: null })), 2000)

      // Update article commentCount on the card immediately
      setArticles((prev) =>
        prev.map((a) => {
          if (a.id === articleId) {
            return { ...a, commentCount: (a.commentCount || 0) + 1 }
          }
          return a
        })
      )
    } catch (err) {
      console.error('Failed to submit comment:', err)
      setCommentFeedback((prev) => ({ ...prev, [articleId]: 'Unable to post comment right now.' }))
      setTimeout(() => setCommentFeedback((prev) => ({ ...prev, [articleId]: null })), 2500)
    } finally {
      setSubmittingComment((prev) => ({ ...prev, [articleId]: false }))
    }
  }

  // Comment action helper functions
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

  const handleCommentLike = async (articleId: string, commentId: string) => {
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

    if (!nextLiked) return

    try {
      const response = await fetch(`/api/articles/${articleId}/comments/${commentId}/like`, {
        method: 'POST',
      })
      if (!response.ok) throw new Error('Failed to sync like')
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

  const handleCommentShare = async (article: Article, commentId: string) => {
    const targetUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/articles/${article.id}#article-comment-${commentId}`
      : ''

    if (!targetUrl) return

    try {
      if (navigator.share) {
        try {
          await navigator.share({
            title: article.title,
            url: targetUrl,
          })
          setCommentActionState(commentId, (current) => ({ ...current, feedback: 'Comment shared.' }))
          clearCommentFeedbackLater(commentId)
          return
        } catch {
          // Fallback to clipboard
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!session) {
      router.push('/login')
      return
    }

    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          content: formData.content,
          isDraft: false // Publish immediately
        })
      })

      if (res.ok) {
        // Refetch all articles to get the new one with full data
        await fetchArticles()
        setFormData({ title: '', content: '' })
        setShowForm(false)
      }
    } catch (error) {
      console.error('Failed to create article:', error)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/articles/${id}`, {
        method: 'DELETE'
      })

      if (res.ok) {
        setArticles(articles.filter(a => a.id !== id))
      }
    } catch (error) {
      console.error('Failed to delete article:', error)
    }
  }

  return (
    <>
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">
        Articles
      </h1>

      {session && (
        <>
          {!showForm ? (
            <button
              onClick={() => setShowForm(true)}
              className="w-full mb-6 p-4 bg-white border border-gray-200 rounded-lg text-sm text-gray-500 hover:bg-gray-50 text-left"
            >
              Write an article...
            </button>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-lg p-6 mb-6 border border-gray-200"
            >
              <input
                type="text"
                placeholder="Article Title"
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 mb-4 placeholder-gray-500 focus:ring-2 focus:ring-blue-200 focus:border-transparent"
              />
              <textarea
                placeholder="Write your article content here..."
                value={formData.content}
                onChange={e => setFormData({ ...formData, content: e.target.value })}
                required
                rows={10}
                className="w-full px-4 py-2 border border-gray-300 rounded bg-white text-gray-900 mb-4 placeholder-gray-500 focus:ring-2 focus:ring-blue-200 focus:border-transparent resize-none"
              />
              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-700 text-white rounded-full hover:bg-blue-800 font-semibold text-sm"
                >
                  Publish
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-full hover:bg-gray-50 font-semibold text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Loading articles...</p>
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg">
          <p className="text-gray-500">
            No articles yet. Be the first to write one!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {articles.map(article => (
            <article
              key={article.id}
              className="bg-white rounded-lg border border-gray-200 p-6"
            >
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                {article.title}
              </h2>
              <div className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                {article.author.image && (
                  <img
                    src={article.author.image}
                    alt={article.author.name}
                    className="w-6 h-6 rounded-full"
                  />
                )}
                <span>{article.author.name}</span>
                <span>•</span>
                <span>{new Date(article.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="text-gray-700 mb-4 line-clamp-3">
                {article.content}
              </p>
              {article.collaboration && article.collaboration.contributors.length > 0 ? (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-1 rounded-full bg-indigo-100 text-indigo-700">
                    Workflow: {article.collaboration.workflowState}
                  </span>
                  <span className="px-2 py-1 rounded-full bg-purple-100 text-purple-700">
                    {article.collaboration.contributors.length} contributor{article.collaboration.contributors.length > 1 ? 's' : ''}
                  </span>
                </div>
              ) : null}
              <Link
                href={`/articles/${article.id}`}
                className="text-blue-600 hover:underline mb-4 inline-block"
              >
                Read more →
              </Link>
              <div className="flex items-center gap-6 pt-4 border-t border-gray-200 text-gray-600">
                <button
                  type="button"
                  onClick={() => handleLike(article.id)}
                  aria-label="Like"
                  className={`flex items-center gap-2 transition ${likedArticles[article.id] ? 'text-red-600' : 'hover:text-red-600'}`}
                >
                  <Heart size={18} className={likedArticles[article.id] ? 'fill-current' : ''} />
                  <span className="text-sm">{article.reactionCount || 0}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleComments(article.id)}
                  aria-label="Comment"
                  className={`flex items-center gap-2 transition ${openComments[article.id] ? 'text-blue-600' : 'hover:text-blue-600'}`}
                >
                  <MessageCircle size={18} />
                  <span className="text-sm">{article.commentCount || 0}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShare(article)}
                  aria-label="Share"
                  className="flex items-center gap-2 hover:text-blue-600 transition"
                >
                  <Share2 size={18} />
                </button>
                {session?.user?.id === article.authorId && (
                  <button
                    type="button"
                    onClick={() => setPendingDeleteArticleId(article.id)}
                    className="ml-auto flex items-center gap-2 hover:text-red-600 transition"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>

              {shareFeedback[article.id] ? (
                <p className="mt-2 text-sm text-blue-700">{shareFeedback[article.id]}</p>
              ) : null}

              {openComments[article.id] && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <h3 className="text-base font-semibold text-gray-900 mb-3">Comments</h3>

                  <form onSubmit={(e) => handleCommentSubmit(e, article.id)} className="mb-4 space-y-3">
                    <textarea
                      value={commentTexts[article.id] || ''}
                      onChange={(e) =>
                        setCommentTexts((prev) => ({ ...prev, [article.id]: e.target.value }))
                      }
                      placeholder={session?.user?.id ? 'Add a comment...' : 'Sign in to add a comment'}
                      rows={2}
                      disabled={!session?.user?.id || submittingComment[article.id]}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-500 focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100 disabled:text-gray-500"
                    />

                    <div className="flex items-center justify-between gap-3">
                      {commentFeedback[article.id] ? (
                        <p className="text-sm text-blue-700">{commentFeedback[article.id]}</p>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        disabled={
                          !session?.user?.id ||
                          submittingComment[article.id] ||
                          !(commentTexts[article.id] || '').trim()
                        }
                        className="rounded-full bg-blue-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {submittingComment[article.id] ? 'Posting...' : 'Post Comment'}
                      </button>
                    </div>
                  </form>

                  {loadingComments[article.id] ? (
                    <p className="text-sm text-gray-500">Loading comments...</p>
                  ) : (articleComments[article.id] || []).length === 0 ? (
                    <p className="text-sm text-gray-500">No comments yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {(articleComments[article.id] || []).map((comment) => (
                        <div
                          id={`article-comment-${comment.id}`}
                          key={comment.id}
                          className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                        >
                          <div className="mb-1 flex items-center gap-2 text-xs text-gray-600">
                            <span className="font-medium text-gray-800">
                              {comment.author?.name || 'Anonymous'}
                            </span>
                            <span>•</span>
                            <span>{new Date(comment.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="text-sm text-gray-800 whitespace-pre-wrap">{comment.content}</p>

                          {(() => {
                            const state = getCommentActionState(comment.id)
                            return (
                              <>
                                <div className="mt-2.5 flex flex-wrap items-center gap-2.5 text-xs text-gray-600">
                                  <button
                                    type="button"
                                    onClick={() => handleCommentLike(article.id, comment.id)}
                                    className={`rounded-full px-3 py-1 border ${
                                      state.liked
                                        ? 'border-red-300 bg-red-50 text-red-700'
                                        : 'border-gray-300 bg-white hover:bg-gray-100'
                                    }`}
                                  >
                                    Like ({state.likeCount})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCommentRepost(comment.id)}
                                    className={`rounded-full px-3 py-1 border ${
                                      state.reposted
                                        ? 'border-green-300 bg-green-50 text-green-700'
                                        : 'border-gray-300 bg-white hover:bg-gray-100'
                                    }`}
                                  >
                                    Repost ({state.repostCount})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCommentShare(article, comment.id)}
                                    className="rounded-full px-3 py-1 border border-gray-300 bg-white hover:bg-gray-100"
                                  >
                                    Share
                                  </button>
                                </div>
                                {state.feedback ? (
                                  <p className="mt-1.5 text-xs text-blue-700">{state.feedback}</p>
                                ) : null}
                              </>
                            )
                          })()}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={!!pendingDeleteArticleId}
        onClose={() => setPendingDeleteArticleId(null)}
        title="Delete article?"
      >
        <p className="text-sm text-gray-600 mb-6">
          This article will be permanently removed.
        </p>
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setPendingDeleteArticleId(null)}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              if (!pendingDeleteArticleId) return
              const articleId = pendingDeleteArticleId
              setPendingDeleteArticleId(null)
              await handleDelete(articleId)
            }}
            className="px-4 py-2 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </Modal>
    </>
  )
}
