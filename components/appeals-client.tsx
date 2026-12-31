'use client'

import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Send } from 'lucide-react'

type AppealStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED'

interface AppealRecord {
  id: string
  contentType: string
  contentId?: string | null
  reason: string
  description: string
  status: AppealStatus
  reviewerNotes?: string | null
  reviewedAt?: string | null
  createdAt: string
}

const CONTENT_TYPES = ['account', 'post', 'comment', 'message', 'job', 'profile'] as const

export function AppealsClient() {
  const [appeals, setAppeals] = useState<AppealRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'ALL' | AppealStatus>('ALL')
  const [form, setForm] = useState({
    contentType: 'account',
    contentId: '',
    reason: '',
    description: ''
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void fetchAppeals()
  }, [])

  const fetchAppeals = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/appeals')
      const data = await response.json()
      setAppeals(data.appeals || [])
    } catch (fetchError) {
      console.error('Error loading appeals:', fetchError)
    } finally {
      setLoading(false)
    }
  }

  const filteredAppeals = useMemo(() => {
    if (statusFilter === 'ALL') {
      return appeals
    }

    return appeals.filter((appeal) => appeal.status === statusFilter)
  }, [appeals, statusFilter])

  const submitAppeal = async (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!form.reason.trim() || !form.description.trim()) {
      setError('Reason and description are required.')
      return
    }

    try {
      setSubmitting(true)
      const response = await fetch('/api/appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentType: form.contentType,
          contentId: form.contentId.trim() || null,
          reason: form.reason.trim(),
          description: form.description.trim()
        })
      })

      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Failed to submit appeal.')
        return
      }

      setForm({ contentType: 'account', contentId: '', reason: '', description: '' })
      setAppeals((current) => [data.appeal, ...current])
    } catch (submitError) {
      console.error('Error submitting appeal:', submitError)
      setError('Failed to submit appeal.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Appeals</h1>
        <p className="text-sm text-gray-600 mt-1">
          Submit an appeal for moderation decisions and track review progress.
        </p>
      </div>

      <form onSubmit={submitAppeal} className="bg-white rounded-lg border border-gray-200 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Content Type</label>
            <select
              value={form.contentType}
              onChange={(event) => setForm((current) => ({ ...current, contentType: event.target.value }))}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            >
              {CONTENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-gray-700 mb-1">Content ID (optional)</label>
            <input
              value={form.contentId}
              onChange={(event) => setForm((current) => ({ ...current, contentId: event.target.value }))}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder="UUID or reference ID"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Reason</label>
          <input
            value={form.reason}
            onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            placeholder="Why this appeal should be reviewed"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm min-h-[120px]"
            placeholder="Share details, context, and any supporting information"
          />
        </div>

        {error ? (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 text-white px-4 py-2 text-sm hover:bg-blue-700 disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          Submit Appeal
        </button>
      </form>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="font-medium text-gray-900">My Appeal History</h2>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'ALL' | AppealStatus)}
            className="rounded-md border border-gray-300 px-2 py-1.5 text-xs"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="UNDER_REVIEW">Under review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="h-14 bg-gray-100 animate-pulse rounded" />
            ))}
          </div>
        ) : filteredAppeals.length === 0 ? (
          <p className="p-6 text-sm text-gray-600">No appeals found for this filter.</p>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredAppeals.map((appeal) => (
              <div key={appeal.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{appeal.reason}</p>
                    <p className="text-xs text-gray-600">
                      {appeal.contentType}
                      {appeal.contentId ? ` • ${appeal.contentId}` : ''} • Submitted{' '}
                      {new Date(appeal.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      appeal.status === 'PENDING'
                        ? 'bg-yellow-100 text-yellow-800'
                        : appeal.status === 'UNDER_REVIEW'
                          ? 'bg-blue-100 text-blue-800'
                          : appeal.status === 'APPROVED'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {appeal.status}
                  </span>
                </div>
                <p className="text-sm text-gray-700">{appeal.description}</p>
                {appeal.reviewerNotes ? (
                  <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded px-2 py-1.5">
                    Reviewer notes: {appeal.reviewerNotes}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
