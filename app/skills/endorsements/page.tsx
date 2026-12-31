'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Header } from '@/components/Header'
import { Sidebar } from '@/components/Sidebar'
import { Heart, MessageSquare, Share2, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import Link from 'next/link'

interface Endorsement {
  id: string
  endorserName: string
  endorserTitle: string
  endorserImage: string
  skillName: string
  skillId: string
  message?: string
  createdAt: Date
  accepted: boolean
}

export default function EndorsementsPage() {
  const { data: session } = useSession()
  const [endorsements, setEndorsements] = useState<Endorsement[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted'>('all')

  useEffect(() => {
    fetchEndorsements()
  }, [])

  const fetchEndorsements = async () => {
    try {
      setLoading(true)
      await new Promise(resolve => setTimeout(resolve, 1200))

      // Mock data
      const mockEndorsements: Endorsement[] = [
        {
          id: '1',
          endorserName: 'Sarah Chen',
          endorserTitle: 'Product Lead at Vercel',
          endorserImage: '/images/avatar-1.jpg',
          skillName: 'Product Management',
          skillId: '1',
          message: 'Excellent product leadership and vision. Highly recommend!',
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          accepted: true
        }, {
          id: '2',
          endorserName: 'Marcus Johnson',
          endorserTitle: 'Engineering Manager at Google',
          endorserImage: '/images/avatar-2.jpg',
          skillName: 'React',
          skillId: '2',
          message: 'Outstanding technical skills and mentorship abilities.',
          createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
          accepted: true
        }, {
          id: '3',
          endorserName: 'Alex Rivera',
          endorserTitle: 'CEO at TechStartup',
          endorserImage: '/images/avatar-3.jpg',
          skillName: 'Leadership',
          skillId: '4',
          message: '',
          createdAt: new Date(Date.now() - 30 * 60 * 1000),
          accepted: false
        }, {
          id: '4',
          endorserName: 'Emma Williams',
          endorserTitle: 'Senior Designer at Adobe',
          endorserImage: '/images/avatar-4.jpg',
          skillName: 'Product Management',
          skillId: '1',
          message: 'Great collaborator and always brings creative solutions to the table.',
          createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
          accepted: false
        }, {
          id: '5',
          endorserName: 'David Park',
          endorserTitle: 'Data Science Lead at Meta',
          endorserImage: '/images/avatar-5.jpg',
          skillName: 'Python',
          skillId: '3',
          message: 'Very strong analytical skills.',
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
          accepted: true
        }, {
          id: '6',
          endorserName: 'Jessica Lee',
          endorserTitle: 'Product Manager at Stripe',
          endorserImage: '/images/avatar-6.jpg',
          skillName: 'Communication',
          skillId: '5',
          message: '',
          createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          accepted: false
        }
      ]

      setEndorsements(mockEndorsements)
    } catch (error) {
      console.error('Failed to fetch endorsements:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAcceptEndorsement = async (id: string) => {
    setEndorsements(endorsements.map(e =>
      e.id === id ? { ...e, accepted: true } : e
    ))
  }

  const handleDeclineEndorsement = async (id: string) => {
    setEndorsements(endorsements.filter(e => e.id !== id))
  }

  const filteredEndorsements = endorsements.filter(e => {
    if (filter === 'pending') return !e.accepted
    if (filter === 'accepted') return e.accepted
    return true
  })

  const stats = {
    total: endorsements.length,
    accepted: endorsements.filter(e => e.accepted).length,
    pending: endorsements.filter(e => !e.accepted).length
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef]">
        
        <div className="flex">
          <Sidebar />
          <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 max-w-[1128px] mx-auto px-6 py-6 w-full">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Endorsements Received</h1>
            <p className="text-gray-600">Recognize and manage endorsements from your network</p>
          </div>

          {/* Stats */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm font-semibold text-gray-600 mb-2">Total Endorsements</p>
              <p className="text-4xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm font-semibold text-gray-600 mb-2">Accepted</p>
              <p className="text-4xl font-bold text-green-700">{stats.accepted}</p>
            </div>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <p className="text-sm font-semibold text-gray-600 mb-2">Pending</p>
              <p className="text-4xl font-bold text-yellow-700">{stats.pending}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-3 mb-8">
            {(['all', 'pending', 'accepted'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full font-semibold transition ${
                  filter === f
                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                    : 'bg-white border border-gray-200 text-gray-900 hover:border-gray-300'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)} {f !== 'all' && ` (${f === 'pending' ? stats.pending : stats.accepted})`}
              </button>
            ))}
          </div>

          {/* Endorsements List */}
          <div className="space-y-4">
            {filteredEndorsements.length > 0 ? (
              filteredEndorsements.map(endorsement => (
                <div
                  key={endorsement.id}
                  className="bg-white rounded-lg border border-gray-200 p-6 hover:border-gray-300 transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    {/* Endorser Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold">
                          {endorsement.endorserName.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">{endorsement.endorserName}</h3>
                          <p className="text-sm text-gray-600">{endorsement.endorserTitle}</p>
                        </div>
                      </div>

                      {/* Skill Endorsement */}
                      <div className="mb-4">
                        <p className="text-sm text-gray-600 mb-1">Endorsed for</p>
                        <Link href={`/skills/${endorsement.skillId}`}>
                          <button className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold hover:bg-blue-200 transition">
                            {endorsement.skillName}
                          </button>
                        </Link>
                      </div>

                      {/* Message */} {endorsement.message && (
                        <p className="text-gray-700 text-sm leading-relaxed italic mb-4">
                          "{endorsement.message}"
                        </p>
                      )} {/* Time */}
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {Math.floor((Date.now() - endorsement.createdAt.getTime()) / (1000 * 60 * 60)) < 24
                          ? `${Math.floor((Date.now() - endorsement.createdAt.getTime()) / (1000 * 60))} minutes ago`
                          : `${Math.floor((Date.now() - endorsement.createdAt.getTime()) / (1000 * 60 * 60 * 24))} days ago`}
                      </p>
                    </div>

                    {/* Status Badge */}
                    <div className="ml-4">
                      {endorsement.accepted ? (
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Accepted
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          Pending
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */} {!endorsement.accepted && (
                    <div className="flex gap-3 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => handleAcceptEndorsement(endorsement.id)}
                        className="flex-1 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                      >
                        <Heart className="w-4 h-4" />
                        Accept
                      </button>
                      <button
                        onClick={() => handleDeclineEndorsement(endorsement.id)}
                        className="flex-1 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg font-semibold hover:bg-gray-50 transition"
                      >
                        Decline
                      </button>
                      <button className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition">
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    </div>
                  )} {endorsement.accepted && (
                    <div className="flex gap-2 pt-4 border-t border-gray-200">
                      <button className="px-4 py-2 text-blue-700 hover:bg-blue-50 rounded-lg transition flex items-center gap-2">
                        <Heart className="w-4 h-4 fill-current" />
                        Like
                      </button>
                      <button className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition">
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-medium mb-2">
                  {filter === 'pending'
                    ? 'No pending endorsements'
                    : filter === 'accepted'
                      ? 'No accepted endorsements yet'
                      : 'No endorsements received yet'}
                </p>
                <p className="text-sm text-gray-500 mb-6">
                  {filter === 'all'
                    ? 'When people endorse your skills, they will appear here'
                    : 'Check back later for new endorsements'}
                </p>
                <Link href="/recommendations">
                  <button className="px-6 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-full font-semibold transition inline-block">
                    Give Recommendations
                  </button>
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
