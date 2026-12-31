'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Gavel, SearchCheck, XCircle } from 'lucide-react'

type AppealStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED'

interface AppealItem {
  id: string
  contentType: string
  contentId?: string | null
  reason: string
  description: string
  status: AppealStatus
  reviewerNotes?: string | null
  reviewedAt?: string | null
  createdAt: string
  user: {
    id: string
    name?: string | null
    email: string
  }
  reviewedBy?: {
    id: string
    name?: string | null
    email: string
  } | null
}

export function AdminAppealsPanel() {
  const [appeals, setAppeals] = useState<AppealItem[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<'ALL' | AppealStatus>('PENDING')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    void fetchAppeals()
  }, [])

  const fetchAppeals = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/appeals')
      const data = await response.json()
      setAppeals(data.appeals || [])
    } catch (error) {
      console.error('Failed to fetch appeals:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateAppeal = async (appealId: string, status: AppealStatus, reviewerNotes?: string) => {
    try {
      setUpdatingId(appealId)
      const response = await fetch(`/api/admin/appeals/${appealId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reviewerNotes })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update appeal')
      }

      setAppeals((current) =>
        current.map((appeal) => (appeal.id === appealId ? data.appeal : appeal))
      )
    } catch (error) {
      console.error('Failed to update appeal:', error)
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredAppeals = useMemo(() => {
    if (statusFilter === 'ALL') {
      return appeals
    }

    return appeals.filter((appeal) => appeal.status === statusFilter)
  }, [appeals, statusFilter])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Appeals Review</h1>
          <p className="text-sm text-gray-600 mt-1">Review user appeals and issue moderation decisions.</p>
        </div>
        <Gavel className="h-8 w-8 text-blue-600" />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 text-sm rounded-full border ${
              statusFilter === status
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="h-16 bg-gray-100 animate-pulse rounded" />
            ))}
          </div>
        ) : filteredAppeals.length === 0 ? (
          <p className="p-8 text-center text-gray-500">No appeals available in this state.</p>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredAppeals.map((appeal) => (
              <div key={appeal.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{appeal.user.name || 'Unknown User'}</p>
                    <p className="text-xs text-gray-600">{appeal.user.email}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {appeal.contentType}
                      {appeal.contentId ? ` • ${appeal.contentId}` : ''} • {new Date(appeal.createdAt).toLocaleString()}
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

                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-800">{appeal.reason}</p>
                  <p className="text-sm text-gray-700">{appeal.description}</p>
                  {appeal.reviewerNotes ? (
                    <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded p-2">
                      Reviewer notes: {appeal.reviewerNotes}
                    </p>
                  ) : null}
                </div>

                {appeal.status === 'PENDING' || appeal.status === 'UNDER_REVIEW' ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={updatingId === appeal.id}
                      onClick={() => updateAppeal(appeal.id, 'UNDER_REVIEW', 'Appeal is being reviewed by admin team.')}
                      className="px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      <SearchCheck className="h-4 w-4" />
                      Mark Under Review
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === appeal.id}
                      onClick={() => updateAppeal(appeal.id, 'APPROVED', 'Appeal approved after policy and context review.')}
                      className="px-4 py-2 text-sm rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === appeal.id}
                      onClick={() => updateAppeal(appeal.id, 'REJECTED', 'Appeal rejected. Original moderation action stands.')}
                      className="px-4 py-2 text-sm rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
