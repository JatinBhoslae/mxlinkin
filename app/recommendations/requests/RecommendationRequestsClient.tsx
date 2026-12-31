'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { ArrowLeft, CheckCircle, X, MessageSquare, Clock, Send } from 'lucide-react'
import Link from 'next/link'

interface RecommendationRequest {
  id: string,
  requesterName: string,
  requesterTitle: string,
  requesterImage: string,
  requestedAt: string
  message?: string,
  status: 'pending' | 'accepted' | 'declined'
}

export function RecommendationRequestsClient() {
  const { data: session } = useSession()
  const [requests, setRequests] = useState<RecommendationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'pending' | 'all'>('pending')
  const [respondingId, setRespondingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchRequests()
  }, [])

  const fetchRequests = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 800))

      const mockRequests: RecommendationRequest[] = [
        {
          id: '1',
          requesterName: 'Sarah Chen',
          requesterTitle: 'Product Director at Google',
          requesterImage: '/images/sarah.jpg',
          requestedAt: '2024-01-20',
          message: 'Hi! I\'d be grateful if you could write a recommendation for my Product Management skills. We worked together for 3 years.',
          status: 'pending'
        }, {
          id: '2',
          requesterName: 'Marcus Johnson',
          requesterTitle: 'Engineering Lead at Microsoft',
          requesterImage: '/images/marcus.jpg',
          requestedAt: '2024-01-18',
          message: '',
          status: 'pending'
        }, {
          id: '3',
          requesterName: 'Emily Rodriguez',
          requesterTitle: 'Design Lead at Figma',
          requesterImage: '/images/emily.jpg',
          requestedAt: '2024-01-15',
          message: 'Would love your thoughts on our collaboration!',
          status: 'accepted'
        }, {
          id: '4',
          requesterName: 'Alex Kumar',
          requesterTitle: 'VP Sales at Salesforce',
          requesterImage: '/images/alex.jpg',
          requestedAt: '2024-01-10',
          message: '',
          status: 'declined'
        }
      ]

      setRequests(mockRequests)
    } catch (error) {
      console.error('Failed to fetch requests:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (id: string) => {
    try {
      setRespondingId(id)
      await new Promise(resolve => setTimeout(resolve, 1000))
      setRequests(prev =>
        prev.map(r => r.id === id ? { ...r, status: 'accepted' } : r)
      )
      setRespondingId(null)
    } catch (error) {
      console.error('Failed to accept request:', error)
      setRespondingId(null)
    }
  }

  const handleDecline = async (id: string) => {
    try {
      setRespondingId(id)
      await new Promise(resolve => setTimeout(resolve, 1000))
      setRequests(prev =>
        prev.map(r => r.id === id ? { ...r, status: 'declined' } : r)
      )
      setRespondingId(null)
    } catch (error) {
      console.error('Failed to decline request:', error)
      setRespondingId(null)
    }
  }

  const filteredRequests = filter === 'pending'
    ? requests.filter(r => r.status === 'pending')
    : requests

  const stats = {
    pending: requests.filter(r => r.status === 'pending').length,
    accepted: requests.filter(r => r.status === 'accepted').length,
    declined: requests.filter(r => r.status === 'declined').length
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="mb-6">
        <Link href="/recommendations">
          <button className="flex items-center gap-2 text-blue-700 font-semibold mb-6 hover:text-blue-800 transition">
            <ArrowLeft className="w-4 h-4" />
            Back to Recommendations
          </button>
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mb-1">Recommendation Requests</h1>
        <p className="text-gray-600">People asking you to write recommendations</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Pending</p>
              <p className="text-3xl font-bold text-gray-900">{stats.pending}</p>
            </div>
            <Clock className="w-8 h-8 text-orange-600 opacity-20" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Completed</p>
              <p className="text-3xl font-bold text-green-700">{stats.accepted}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-600 opacity-20" />
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Declined</p>
              <p className="text-3xl font-bold text-gray-700">{stats.declined}</p>
            </div>
            <X className="w-8 h-8 text-gray-600 opacity-20" />
          </div>
        </div>
      </div>

      <div className="mb-6">
        <div className="flex gap-2">
          {(['pending', 'all'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full font-semibold text-sm transition ${
                filter === f
                  ? 'bg-blue-700 text-white'
                  : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
              }`}
            >
              {f === 'pending' ? 'Pending' : 'All Requests'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">
              {filter === 'pending' ? 'No pending requests' : 'No requests'}
            </p>
            {filter === 'pending' && (
              <p className="text-sm text-gray-500 mt-2">
                You're all caught up!
              </p>
            )}
          </div>
        ) : (
          filteredRequests.map(req => (
            <div
              key={req.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <img
                    src={req.requesterImage}
                    alt={req.requesterName}
                    className="w-14 h-14 rounded-full bg-gray-200"
                  />
                  <div>
                    <p className="font-semibold text-gray-900">{req.requesterName}</p>
                    <p className="text-sm text-gray-600">{req.requesterTitle}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Requested {new Date(req.requestedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {req.status === 'pending' && (
                  <span className="px-3 py-1 bg-orange-100 rounded-full text-xs font-semibold text-orange-700">
                    Pending
                  </span>
                )}
                {req.status === 'accepted' && (
                  <span className="px-3 py-1 bg-green-100 rounded-full text-xs font-semibold text-green-700">
                    Completed
                  </span>
                )}
                {req.status === 'declined' && (
                  <span className="px-3 py-1 bg-gray-100 rounded-full text-xs font-semibold text-gray-700">
                    Declined
                  </span>
                )}
              </div>

              {req.message && (
                <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
                  <p className="text-sm text-gray-700">"{req.message}"</p>
                </div>
              )}

              {req.status === 'pending' ? (
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => setRespondingId(respondingId === req.id ? null : req.id)}
                    className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Accept & Write
                  </button>
                  <button
                    onClick={() => handleDecline(req.id)}
                    disabled={respondingId === req.id}
                    className="px-4 py-2 border border-gray-300 rounded-full text-gray-900 font-semibold hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>
              ) : (
                <div className="pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    {req.status === 'accepted'
                      ? 'You completed this recommendation'
                      : 'You declined this request'}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-8">
        <h3 className="font-semibold text-blue-900 mb-2">Tips for Writing Great Recommendations</h3>
        <ul className="text-sm text-blue-800 space-y-2">
          <li>• Include specific examples and accomplishments</li>
          <li>• Be honest and genuine in your assessment</li>
          <li>• Focus on their professional strengths</li>
          <li>• Recommendations usually take 5-10 minutes to write</li>
        </ul>
      </div>
    </>
  )
}
