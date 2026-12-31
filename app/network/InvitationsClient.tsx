'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Users, Check, X, Clock, AlertCircle, MessageCircle } from 'lucide-react'
import Link from 'next/link'

interface Invitation {
  id: string
  fromUserId: string
  fromUser: {
    id: string
    name: string
    email: string
    image?: string
  }
  message?: string
  createdAt: string
}

export default function InvitationsClient() {
  const { data: session } = useSession()
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'with-message'>('all')
  const [processingId, setProcessingId] = useState<string | null>(null)

  useEffect(() => {
    fetchInvitations()
  }, [])

  const fetchInvitations = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/network/requests?type=incoming')
      const data = await res.json()
      setInvitations(data.requests || [])
    } catch (error) {
      console.error('Failed to fetch invitations:', error)
      setInvitations([])
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (id: string) => {
    try {
      setProcessingId(id)
      const res = await fetch(`/api/network/requests/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept' })
      })

      if (res.ok) {
        setInvitations(invitations.filter(inv => inv.id !== id))
      } else {
        console.error('Failed to accept invitation')
      }
    } catch (error) {
      console.error('Failed to accept invitation:', error)
    } finally {
      setProcessingId(null)
    }
  }

  const handleDecline = async (id: string) => {
    try {
      setProcessingId(id)
      const res = await fetch(`/api/network/requests/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject' })
      })

      if (res.ok) {
        setInvitations(invitations.filter(inv => inv.id !== id))
      } else {
        console.error('Failed to decline invitation')
      }
    } catch (error) {
      console.error('Failed to decline invitation:', error)
    } finally {
      setProcessingId(null)
    }
  }

  const filteredInvitations = invitations.filter(inv =>
    filter === 'all' || (filter === 'with-message' && inv.message)
  )

  const stats = {
    total: invitations.length,
    withMessage: invitations.filter(i => i.message).length
  }

  if (loading) {
    return (
      <main className="flex-1 max-w-[1128px] mx-auto px-4 md:px-6 py-6">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
              <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 max-w-[1128px] mx-auto px-4 md:px-6 py-6 w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invitations</h1>
          <p className="text-sm text-gray-500 mt-1">Manage pending connection requests</p>
        </div>
        <Link href="/network">
          <button className="px-6 py-2 border border-gray-300 bg-white text-sm text-gray-900 rounded-full font-semibold hover:bg-gray-100 transition">
            Back to Network
          </button>
        </Link>
      </div>

      {/* Stats */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-8">
        <div className="grid grid-cols-2 gap-8">
          <div className="border-r border-gray-200 pr-8">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Total Invitations</p>
            <p className="text-4xl font-bold text-gray-900 mt-2">{stats.total}</p>
          </div>
          <div className="pl-8">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">With Message</p>
            <p className="text-4xl font-bold text-gray-900 mt-2">{stats.withMessage}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-8">
        {(['all', 'with-message'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-5 py-2 rounded-full text-sm font-semibold transition ${
              filter === f
                ? 'bg-gray-800 text-white hover:bg-gray-900'
                : 'bg-gray-100 text-gray-900 border border-transparent hover:border-gray-300'
            }`}
          >
            {f === 'all' ? `All (${stats.total})` : `Message (${stats.withMessage})`}
          </button>
        ))}
      </div>

      {/* Invitations List */}
      {filteredInvitations.length > 0 ? (
        <div className="space-y-4">
          {filteredInvitations.map(invitation => (
            <div
              key={invitation.id}
              className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
            >
              <div className="flex items-start gap-4">
                {/* Avatar */}
                <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                  {invitation.fromUser.name.charAt(0).toUpperCase()}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="mb-3">
                    <Link href={`/profiles/${invitation.fromUserId}`}>
                      <h3 className="font-bold text-gray-900 hover:text-blue-700 transition">
                        {invitation.fromUser.name}
                      </h3>
                    </Link>
                    <p className="text-sm text-gray-600 mb-1">{invitation.fromUser.email}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-4">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {Math.floor(
                          (Date.now() - new Date(invitation.createdAt).getTime()) / 
                          (1000 * 60 * 60 * 24)
                        )} days ago
                      </span>
                    </p>
                  </div>

                  {/* Message */}
                  {invitation.message && (
                    <div className="mb-4 p-3 bg-blue-50 border-l-4 border-blue-700 rounded">
                      <p className="text-sm text-gray-700 italic">
                        "{invitation.message}"
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => handleAccept(invitation.id)}
                      disabled={processingId === invitation.id}
                      className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm rounded-full font-semibold transition"
                    >
                      <Check className="w-4 h-4 inline mr-2" />
                      Accept
                    </button>
                    <button
                      onClick={() => handleDecline(invitation.id)}
                      disabled={processingId === invitation.id}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 text-sm rounded-full font-semibold hover:border-gray-400 hover:bg-gray-50 disabled:opacity-50 transition"
                    >
                      <X className="w-4 h-4 inline mr-2" />
                      Decline
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-16 text-center">
          <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-gray-900 mb-2">
            {filter === 'with-message'
              ? 'No messages yet'
              : 'All caught up!'}
          </h2>
          <p className="text-sm text-gray-600 mb-6 max-w-xs mx-auto">
            {filter === 'all'
              ? 'You have no pending invitations. Start building your network.'
              : 'View all invitations to discover new connections'}
          </p>
          <Link href="/network">
            <button className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm rounded-full font-semibold transition inline-block">
              Explore Network
            </button>
          </Link>
        </div>
      )}
    </main>
  )
}
