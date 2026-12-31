'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import Link from 'next/link'

interface ProfileViewer {
  id: string,
  viewerId: string,
  profileId: string,
  viewedAt: string,
  viewer: {
    id: string,
    name: string
    photoUrl?: string
    headline?: string
    company?: {
      name: string
    }
  }
}

interface ViewAnalytics {
  totalViews: number,
  viewsThisWeek: number,
  viewsThisMonth: number,
  uniqueViewers: number,
  topViewers: ProfileViewer[],
  recentViewers: ProfileViewer[]
}

export function WhoViewedClient() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const { showToast } = useToast()
  
  const [analytics, setAnalytics] = useState<ViewAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterPeriod, setFilterPeriod] = useState<'all' | 'month' | 'week'>('all')

  useEffect(() => {
    if (status === 'loading') return
    if (status === 'unauthenticated' || !session) {
      router.push('/auth/signin')
      return
    }

    fetchProfileViews()
  }, [session, status, router])

  const fetchProfileViews = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/profile/views?limit=50')
      if (!response.ok) {
        throw new Error('Failed to fetch profile views')
      }

      const data = await response.json()
      setAnalytics(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load profile views'
      setError(message)
      showToast(message, 'error')
    } finally {
      setLoading(false)
    }
  }
  const getFilteredViewers = () => {
    if (!analytics) return []

    const now = new Date()
    const viewers = analytics.recentViewers || []

    return viewers.filter(viewer => {
      const viewDate = new Date(viewer.viewedAt)
      
      switch (filterPeriod) {
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          return viewDate >= weekAgo
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          return viewDate >= monthAgo
        default:
          return true
      }
    })
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffMins = Math.floor(diffMs / (1000 * 60))

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    
    return date.toLocaleDateString('en-US', { 
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    })
  }

  if (loading) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6 flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-300 border-t-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <p className="text-red-600 font-semibold mb-4">{error}</p>
        <button
          onClick={fetchProfileViews}
          className="px-4 py-2 bg-red-600 text-white rounded-full hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg text-center py-12">
        <p className="text-gray-600">No data available</p>
      </div>
    )
  }

  const filteredViewers = getFilteredViewers()

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <Link 
          href="/profile"
          className="text-blue-700 hover:underline flex items-center gap-2 mb-4 text-sm font-semibold"
        >
          ← Back to Profile
        </Link>
        <h1 className="text-2xl font-semibold text-gray-900">Who Viewed Your Profile</h1>
        <p className="text-gray-600 mt-2">See who's interested in your profile</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="text-gray-600 text-sm font-semibold">Total Views</div>
          <div className="text-2xl font-semibold text-gray-900 mt-2">
            {analytics.totalViews}
          </div>
          <div className="text-xs text-gray-500 mt-2">All time</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="text-gray-600 text-sm font-semibold">This Month</div>
          <div className="text-2xl font-semibold text-blue-700 mt-2">
            {analytics.viewsThisMonth}
          </div>
          <div className="text-xs text-gray-500 mt-2">Last 30 days</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="text-gray-600 text-sm font-semibold">This Week</div>
          <div className="text-2xl font-semibold text-blue-700 mt-2">
            {analytics.viewsThisWeek}
          </div>
          <div className="text-xs text-gray-500 mt-2">Last 7 days</div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="text-gray-600 text-sm font-semibold">Unique Viewers</div>
          <div className="text-2xl font-semibold text-gray-900 mt-2">
            {analytics.uniqueViewers}
          </div>
          <div className="text-xs text-gray-500 mt-2">Total people</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-4 mb-6 border-b border-gray-200">
        <button
          onClick={() => setFilterPeriod('all')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${
            filterPeriod === 'all'
              ? 'border-gray-900 text-gray-900'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          All Time
        </button>
        <button
          onClick={() => setFilterPeriod('month')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${
            filterPeriod === 'month'
              ? 'border-gray-900 text-gray-900'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          This Month
        </button>
        <button
          onClick={() => setFilterPeriod('week')}
          className={`px-4 py-3 font-semibold text-sm border-b-2 transition-colors ${
            filterPeriod === 'week'
              ? 'border-gray-900 text-gray-900'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          This Week
        </button>
      </div>

      {/* Viewers List */}
      {filteredViewers.length > 0 ? (
        <div className="space-y-3">
          {filteredViewers.map((viewer) => (
            <ProfileViewerCard key={viewer.id} viewer={viewer} formatDate={formatDate} />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
          <div className="text-gray-400 mb-4">
            <svg
              className="w-16 h-16 mx-auto"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No viewers in this period
          </h3>
          <p className="text-gray-600">
            Check back later to see who views your profile
          </p>
        </div>
      )}

      {/* Info Banner */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">How to Get More Views</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>✓ Complete your profile (include photo and headline)</li>
          <li>✓ Share valuable content and engage with your network</li>
          <li>✓ Use keywords in your headline that match your industry</li>
          <li>✓ Request recommendations to boost credibility</li>
          <li>✓ Connect with people in your industry</li>
        </ul>
      </div>
    </>
  )
}

// Viewer Card Component
function ProfileViewerCard({ 
  viewer,
  formatDate 
}: { 
  viewer: ProfileViewer,
  formatDate: (date: string) => string
}) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          {/* Profile Photo */}
          <div className="flex-shrink-0">
            {viewer.viewer.photoUrl ? (
              <img
                src={viewer.viewer.photoUrl}
                alt={viewer.viewer.name}
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold">
                {viewer.viewer.name.charAt(0)}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <Link
              href={`/profiles/${viewer.viewerId}`}
              className="font-semibold text-gray-900 hover:text-blue-700"
            >
              {viewer.viewer.name}
            </Link>
            {viewer.viewer.headline && (
              <p className="text-sm text-gray-600">{viewer.viewer.headline}</p>
            )}
            {viewer.viewer.company && (
              <p className="text-sm text-gray-500">{viewer.viewer.company.name}</p>
            )}
          </div>
        </div>

        {/* Metadata */}
        <div className="text-right">
          <div className="text-sm text-gray-500 mb-3">
            {formatDate(viewer.viewedAt)}
          </div>
          <Link
            href={`/profiles/${viewer.viewerId}`}
            className="px-4 py-2 bg-blue-50 text-blue-700 rounded-full text-sm font-semibold hover:bg-blue-100 transition-colors"
          >
            View Profile
          </Link>
        </div>
      </div>
    </div>
  )
}
