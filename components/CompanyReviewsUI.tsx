'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Star, ThumbsUp, ThumbsDown, Building2, Filter } from 'lucide-react'

interface Review {
  id: string
  companyId: string
  userId: string
  rating: number
  title: string
  pros: string | null
  cons: string | null
  isCurrentEmployee: boolean
  jobTitle: string | null
  verified: boolean
  helpfulCount: number
  createdAt: string
  user?: {
    id: string
    name: string | null
    profile?: {
      photoUrl?: string | null
      headline?: string | null
    } | null
  }
}

interface NewReview {
  rating: number
  title: string
  pros: string
  cons: string
  isCurrentEmployee: boolean
  jobTitle: string
}

const emptyReview: NewReview = {
  rating: 5,
  title: '',
  pros: '',
  cons: '',
  isCurrentEmployee: false,
  jobTitle: '',
}

export function CompanyReviewsUI({ companyId }: { companyId: string }) {
  const { data: session } = useSession()
  const [reviews, setReviews] = useState<Review[]>([])
  const [averageRating, setAverageRating] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isWriting, setIsWriting] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({})
  const [filter, setFilter] = useState({ rating: '', employment: '' })

  const [newReview, setNewReview] = useState<NewReview>(emptyReview)

  const fetchReviews = useCallback(async (signal?: AbortSignal) => {
    setLoading(true)
    setLoadError('')
    try {
      const params = new URLSearchParams()
      if (filter.rating) params.set('rating', filter.rating)
      if (filter.employment) params.set('employment', filter.employment)

      const response = await fetch(
        `/api/companies/${encodeURIComponent(companyId)}/reviews?${params.toString()}`,
        { signal },
      )
      if (!response.ok) throw new Error(`Failed to fetch reviews (status ${response.status})`)

      const data = (await response.json()) as {
        reviews?: Review[]
        total?: number
        averageRating?: number
      }
      setReviews(Array.isArray(data.reviews) ? data.reviews : [])
      setTotal(typeof data.total === 'number' ? data.total : data.reviews?.length ?? 0)
      setAverageRating(typeof data.averageRating === 'number' ? data.averageRating : 0)
    } catch (error) {
      if (signal?.aborted) return
      console.error('Failed to load company reviews:', error)
      setLoadError('Unable to load reviews. Please try again later.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [companyId, filter])

  useEffect(() => {
    const controller = new AbortController()
    void fetchReviews(controller.signal)
    return () => controller.abort()
  }, [fetchReviews])

  const submitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!session?.user?.id) return

    if (!newReview.title.trim() || newReview.rating < 1 || newReview.rating > 5) {
      setSubmitError('A rating (1-5) and title are required.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(companyId)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: newReview.rating,
          title: newReview.title.trim(),
          pros: newReview.pros.trim() || null,
          cons: newReview.cons.trim() || null,
          isCurrentEmployee: newReview.isCurrentEmployee,
          jobTitle: newReview.jobTitle.trim() || null,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        const message =
          response.status === 401
            ? 'Sign in to write a review.'
            : typeof result.error === 'string'
              ? result.error
              : 'Unable to submit your review.'
        throw new Error(message)
      }

      await fetchReviews()
      setNewReview(emptyReview)
      setIsWriting(false)
    } catch (error) {
      console.error('Failed to submit review:', error)
      setSubmitError(error instanceof Error ? error.message : 'Unable to submit your review.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Optimistic helpful vote. The schema stores helpfulCount but exposes no vote
  // endpoint, so we update the count locally and note it per review.
  const markHelpful = (reviewId: string, helpful: boolean) => {
    setReviews((current) => current.map((review) => {
      if (review.id !== reviewId) return review
      const previous = helpfulVotes[reviewId]
      let nextCount = review.helpfulCount
      if (previous === true) nextCount -= 1
      if (previous === false) nextCount -= 1
      if (helpful) nextCount += 1
      return { ...review, helpfulCount: Math.max(0, nextCount) }
    }))
    setHelpfulVotes((current) => {
      const next = { ...current }
      if (next[reviewId] === helpful) delete next[reviewId]
      else next[reviewId] = helpful
      return next
    })
  }

  const ratingBreakdown = useMemo(() => {
    const counts = new Map<number, number>()
    for (const review of reviews) {
      counts.set(review.rating, (counts.get(review.rating) ?? 0) + 1)
    }
    return [5, 4, 3, 2, 1].map((rating) => {
      const count = counts.get(rating) ?? 0
      return { rating, count, percentage: reviews.length ? Math.round((count / reviews.length) * 100) : 0 }
    })
  }, [reviews])

  const renderStars = (rating: number) => (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={`h-4 w-4 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
        />
      ))}
    </div>
  )

  const filteredReviews = useMemo(() => reviews.filter((review) => {
    if (filter.rating && review.rating !== Number(filter.rating)) return false
    if (filter.employment && (review.isCurrentEmployee ? 'CURRENT' : 'FORMER') !== filter.employment) return false
    return true
  }), [reviews, filter])

  return (
    <div>
      {/* Stats Header */}
      {total > 0 && (
        <div className="rounded-lg border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-5xl font-bold text-gray-900">{averageRating.toFixed(1)}</div>
              <div className="flex justify-center my-2">{renderStars(Math.round(averageRating))}</div>
              <div className="text-sm text-gray-600">{total} reviews</div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-700 mb-3">Rating Breakdown</p>
              {ratingBreakdown.map((item) => (
                <div key={item.rating} className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-12">{item.rating} stars</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div className="bg-yellow-400 h-2 rounded-full" style={{ width: `${item.percentage}%` }} />
                  </div>
                  <span className="text-sm text-gray-600 w-8 text-right">{item.count}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => setIsWriting((current) => !current)}
                className="px-6 py-3 bg-[#0a66c2] text-white font-semibold rounded-full hover:bg-[#004182] transition-colors"
              >
                {isWriting ? 'Close form' : 'Write a Review'}
              </button>
            </div>
          </div>
        </div>
      )}

      {total === 0 && !loading && !loadError && (
        <div className="mb-6 flex flex-col items-start gap-3">
          {!session?.user?.id ? (
            <p className="text-sm text-gray-700">
              <Link href="/login" className="font-semibold text-[#0a66c2] hover:underline">Sign in</Link> to write a review.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setIsWriting(true)}
              className="px-6 py-3 bg-[#0a66c2] text-white font-semibold rounded-full hover:bg-[#004182] transition-colors"
            >
              Write a Review
            </button>
          )}
        </div>
      )}

      {/* Write Review Form */}
      {isWriting && (
        <form
          onSubmit={(event) => void submitReview(event)}
          className="rounded-lg border border-gray-200 bg-white p-6 mb-6"
        >
          <h3 className="text-xl font-bold text-gray-900 mb-4">Share Your Experience</h3>

          {submitError && (
            <p role="alert" className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {submitError}
            </p>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Overall Rating *</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setNewReview({ ...newReview, rating: star })}
                    className="rounded p-1 hover:bg-yellow-50"
                  >
                    <Star
                      className={`h-8 w-8 cursor-pointer ${star <= newReview.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                        }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Review Title *</label>
              <input
                type="text"
                required
                value={newReview.title}
                onChange={(e) => setNewReview({ ...newReview, title: e.target.value })}
                placeholder="e.g., Great place to work"
                className="platform-input w-full px-4 py-2 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Job Title</label>
                <input
                  type="text"
                  value={newReview.jobTitle}
                  onChange={(e) => setNewReview({ ...newReview, jobTitle: e.target.value })}
                  placeholder="e.g., Software Engineer"
                  className="platform-input w-full px-4 py-2 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Employment Status</label>
                <select
                  value={newReview.isCurrentEmployee ? 'CURRENT' : 'FORMER'}
                  onChange={(e) =>
                    setNewReview({ ...newReview, isCurrentEmployee: e.target.value === 'CURRENT' })
                  }
                  className="platform-input w-full px-4 py-2 rounded-lg text-sm"
                >
                  <option value="CURRENT">Current Employee</option>
                  <option value="FORMER">Former Employee</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Pros</label>
              <textarea
                value={newReview.pros}
                onChange={(e) => setNewReview({ ...newReview, pros: e.target.value })}
                rows={3}
                placeholder="What are the best things about working here?"
                className="platform-input w-full px-4 py-2 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Cons</label>
              <textarea
                value={newReview.cons}
                onChange={(e) => setNewReview({ ...newReview, cons: e.target.value })}
                rows={3}
                placeholder="What could be improved?"
                className="platform-input w-full px-4 py-2 rounded-lg text-sm"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
              <button
                type="button"
                onClick={() => setIsWriting(false)}
                className="px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filters */}
      {total > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <Filter className="h-5 w-5 text-gray-600" aria-hidden="true" />
            <select
              aria-label="Filter by rating"
              value={filter.rating}
              onChange={(e) => setFilter({ ...filter, rating: e.target.value })}
              className="platform-input px-3 py-2 rounded-lg text-sm"
            >
              <option value="">All Ratings</option>
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>{value} Star{value > 1 ? 's' : ''}</option>
              ))}
            </select>
            <select
              aria-label="Filter by employment status"
              value={filter.employment}
              onChange={(e) => setFilter({ ...filter, employment: e.target.value })}
              className="platform-input px-3 py-2 rounded-lg text-sm"
            >
              <option value="">All Employees</option>
              <option value="CURRENT">Current</option>
              <option value="FORMER">Former</option>
            </select>
          </div>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {loadError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {loadError}
          </p>
        )}
        {loading && reviews.length === 0 ? (
          <div className="text-center py-8 text-gray-600">Loading reviews...</div>
        ) : filteredReviews.length === 0 ? (
          <div className="text-center py-12 text-gray-600">
            <Building2 className="h-16 w-16 text-gray-400 mx-auto mb-4" aria-hidden="true" />
            <p>{total === 0 ? 'No reviews yet. Be the first to review!' : 'No reviews match your filters.'}</p>
          </div>
        ) : (
          filteredReviews.map((review) => (
            <article key={review.id} className="rounded-lg border border-gray-200 bg-white p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    {renderStars(review.rating)}
                    <span className="text-sm font-semibold text-gray-900">{review.rating}.0</span>
                    {review.verified && (
                      <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                        Verified
                      </span>
                    )}
                  </div>
                  <h4 className="text-lg font-bold text-gray-900">{review.title}</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    {review.user?.name || 'Member'} • {review.jobTitle || 'Employee'} •{' '}
                    {review.isCurrentEmployee ? 'Current Employee' : 'Former Employee'}
                  </p>
                </div>
                <time dateTime={review.createdAt} className="text-xs text-gray-500">
                  {new Date(review.createdAt).toLocaleDateString()}
                </time>
              </div>

              <div className="space-y-3 mb-4">
                {review.pros && (
                  <div>
                    <p className="text-sm font-semibold text-green-700">Pros</p>
                    <p className="text-sm whitespace-pre-wrap text-gray-800">{review.pros}</p>
                  </div>
                )}
                {review.cons && (
                  <div>
                    <p className="text-sm font-semibold text-red-700">Cons</p>
                    <p className="text-sm whitespace-pre-wrap text-gray-800">{review.cons}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 text-sm">
                <button
                  type="button"
                  aria-pressed={helpfulVotes[review.id] === true}
                  onClick={() => markHelpful(review.id, true)}
                  className={`flex items-center gap-1 hover:text-green-600 ${helpfulVotes[review.id] === true ? 'text-green-600 font-semibold' : 'text-gray-600'
                    }`}
                >
                  <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                  Helpful ({review.helpfulCount})
                </button>
                <button
                  type="button"
                  aria-pressed={helpfulVotes[review.id] === false}
                  onClick={() => markHelpful(review.id, false)}
                  className={`flex items-center gap-1 hover:text-red-600 ${
                    helpfulVotes[review.id] === false ? 'text-red-600 font-semibold' : 'text-gray-600'
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" aria-hidden="true" />
                  Not Helpful ({helpfulVotes[review.id] === false ? 1 : 0})
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
