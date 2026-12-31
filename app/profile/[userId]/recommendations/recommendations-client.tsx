'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { useSession } from 'next-auth/react'

interface Recommendation {
  id: string
  title: string
  content: string
  relationship: string | null
  createdAt: string
  giver: {
    id: string
    name: string | null
    image: string | null
  }
}

export default function RecommendationsClient({ userId }: { userId: string }) {
  const { data: session } = useSession()
  const [items, setItems] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    title: '',
    relationship: '',
    content: '',
  })

  const fetchRecommendations = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/profile/${userId}/recommendations`)
      if (!response.ok) throw new Error('Failed to load recommendations')
      const data: Recommendation[] = await response.json()
      setItems(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load recommendations')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRecommendations()
  }, [userId])

  const canSubmit =
    Boolean(session?.user?.id) &&
    session?.user?.id !== userId &&
    form.title.trim().length > 0 &&
    form.content.trim().length > 0

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return

    try {
      setSubmitting(true)
      setError(null)

      const response = await fetch(`/api/profile/${userId}/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          relationship: form.relationship.trim() || null,
          content: form.content.trim(),
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to submit recommendation')
      }

      setForm({ title: '', relationship: '', content: '' })
      fetchRecommendations()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit recommendation')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="max-w-[1128px] mx-auto p-4 md:p-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h1 className="text-2xl font-bold text-gray-900">Recommendations</h1>
        <p className="text-sm text-gray-600 mt-1">Professional endorsements from your network.</p>
      </div>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">{error}</div>
      )}

      {session?.user?.id && session.user.id !== userId && (
        <form onSubmit={onSubmit} className="mt-4 bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Write a recommendation</h2>
          <input
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Title"
          />
          <input
            value={form.relationship}
            onChange={(e) => setForm((prev) => ({ ...prev, relationship: e.target.value }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            placeholder="Relationship (optional)"
          />
          <textarea
            value={form.content}
            onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm min-h-[120px]"
            placeholder="Share specific examples of collaboration and impact"
          />
          <button
            type="submit"
            disabled={!canSubmit || submitting}
            className="rounded-full bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit recommendation'}
          </button>
        </form>
      )}

      <div className="mt-4 bg-white rounded-lg border border-gray-200 p-6">
        {loading ? (
          <p className="text-sm text-gray-600">Loading recommendations...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-gray-600">No recommendations yet.</p>
        ) : (
          <div className="space-y-5">
            {items.map((recommendation) => (
              <article key={recommendation.id} className="border-b border-gray-100 pb-5 last:border-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center text-xs font-semibold text-gray-700">
                    {recommendation.giver?.image ? (
                      <Image
                        src={recommendation.giver.image}
                        alt={recommendation.giver.name || 'User'}
                        width={40}
                        height={40}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (recommendation.giver?.name || 'U').charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900">{recommendation.title}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {recommendation.giver?.name || 'Connection'}
                      {recommendation.relationship ? ` • ${recommendation.relationship}` : ''}
                    </p>
                    <p className="text-sm text-gray-700 mt-2 whitespace-pre-wrap">{recommendation.content}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
