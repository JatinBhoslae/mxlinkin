'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react'

type VerificationStatus = 'PENDING' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED'

interface VerificationRequest {
  id: string
  description?: string | null
  status: VerificationStatus
  createdAt: string
  resolvedAt?: string | null
  reporter: {
    id: string
    name?: string | null
    email: string
    image?: string | null
  }
  resolvedBy?: {
    id: string
    name?: string | null
    email: string
  } | null
}

export function AdminVerificationPanel() {
  const [requests, setRequests] = useState<VerificationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'ALL' | VerificationStatus>('PENDING')

  useEffect(() => {
    void fetchRequests()
  }, [])

  const fetchRequests = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/verification-requests')
      const data = await response.json()
      setRequests(data.requests || [])
    } catch (error) {
      console.error('Failed to fetch verification requests:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateRequest = async (requestId: string, action: 'approve' | 'reject') => {
    try {
      setUpdatingId(requestId)
      const response = await fetch(`/api/admin/verification-requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      })

      if (!response.ok) {
        throw new Error('Failed to update verification request')
      }

      const data = await response.json()
      setRequests((current) =>
        current.map((item) => (item.id === requestId ? { ...item, ...data.request } : item))
      )
    } catch (error) {
      console.error('Failed to update verification request:', error)
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredRequests = useMemo(() => {
    if (filter === 'ALL') {
      return requests
    }

    return requests.filter((request) => request.status === filter)
  }, [filter, requests])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Profile Verification Requests</h1>
          <p className="text-sm text-gray-600 mt-1">
            Review identity verification requests and grant verified profile badges.
          </p>
        </div>
        <ShieldCheck className="h-8 w-8 text-blue-600" />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`px-3 py-1.5 text-sm rounded-full border ${
              filter === status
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
        ) : filteredRequests.length === 0 ? (
          <p className="p-8 text-center text-gray-500">No verification requests in this state.</p>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredRequests.map((request) => (
              <div key={request.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {request.reporter.name || 'Unknown User'}
                    </p>
                    <p className="text-xs text-gray-600">{request.reporter.email}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Requested {new Date(request.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      request.status === 'PENDING'
                        ? 'bg-yellow-100 text-yellow-800'
                        : request.status === 'REVIEWING'
                          ? 'bg-blue-100 text-blue-800'
                          : request.status === 'RESOLVED'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {request.status}
                  </span>
                </div>

                {request.description ? (
                  <p className="text-sm text-gray-700 bg-gray-50 rounded p-3">{request.description}</p>
                ) : null}

                {request.status === 'PENDING' || request.status === 'REVIEWING' ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={updatingId === request.id}
                      onClick={() => updateRequest(request.id, 'approve')}
                      className="px-4 py-2 text-sm rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve + Badge
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === request.id}
                      onClick={() => updateRequest(request.id, 'reject')}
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
