'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { FeatureFlagsPanel } from '@/components/feature-flags-panel'
import { isAdminSession } from '@/lib/admin-helpers'
import Link from 'next/link'
import {
  Shield,
  Users,
  Flag,
  Gavel,
  BarChart3,
  Settings,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Crown
} from 'lucide-react'

interface AdminStats {
  totalUsers: number,
  activeUsers: number,
  suspendedUsers: number,
  bannedUsers: number,
  pendingReports: number,
  resolvedReports: number,
  totalPosts: number,
  totalJobs: number
}

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeSection, setActiveSection] = useState<'dashboard' | 'settings' | 'features'>('dashboard')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    // Check if user is admin
    if (!isAdminSession(session)) {
      router.push('/')
      return
    }

    fetchStats()
  }, [session, status, router])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching admin stats:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading || status === 'loading') {
    return (
      <div className="min-h-screen bg-[#f3f2ef] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-[1128px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-7 w-7 text-blue-600" />
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
                <p className="text-xs text-gray-600">Platform Management & Moderation</p>
              </div>
            </div>
            <Link
              href="/"
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              Back to Platform
            </Link>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-[1128px] mx-auto px-6 border-t border-gray-200">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`px-4 py-3 border-b-2 text-sm font-medium transition-colors ${
                activeSection === 'dashboard'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveSection('features')}
              className={`px-4 py-3 border-b-2 text-sm font-medium transition-colors ${
                activeSection === 'features'
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Feature Flags
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Dashboard Section */}
        {activeSection === 'dashboard' && (
          <>
            {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Users</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {(stats?.totalUsers ?? 0).toLocaleString()}
                </p>
              </div>
              <Users className="h-12 w-12 text-blue-500 opacity-75" />
            </div>
            <div className="mt-4 flex gap-4 text-xs">
              <span className="text-green-600 flex items-center gap-1">
                <CheckCircle className="h-3 w-3" />
                {stats?.activeUsers || 0} active
              </span>
              <span className="text-yellow-600 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {stats?.suspendedUsers || 0} suspended
              </span>
              <span className="text-red-600 flex items-center gap-1">
                <XCircle className="h-3 w-3" />
                {stats?.bannedUsers || 0} banned
              </span>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Reports</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {stats?.pendingReports || '0'}
                </p>
              </div>
              <Flag className="h-12 w-12 text-red-500 opacity-75" />
            </div>
            <div className="mt-4 text-xs text-gray-600">
              {stats?.resolvedReports || 0} resolved this month
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Posts</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {(stats?.totalPosts ?? 0).toLocaleString()}
                </p>
              </div>
              <BarChart3 className="h-12 w-12 text-purple-500 opacity-75" />
            </div>
            <div className="mt-4 text-xs text-gray-600">
              Platform content activity
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Jobs</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {(stats?.totalJobs ?? 0).toLocaleString()}
                </p>
              </div>
              <Settings className="h-12 w-12 text-green-500 opacity-75" />
            </div>
            <div className="mt-4 text-xs text-gray-600">
              Job postings currently open
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            href="/admin/reports"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-red-100 rounded-lg p-3">
                <Flag className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Review Reports</h3>
                <p className="text-sm text-gray-600">
                  {stats?.pendingReports || 0} pending review
                </p>
              </div>
            </div>
          </Link>

            <Link
              href="/admin/verification"
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                <div className="bg-indigo-100 rounded-lg p-3">
                  <Shield className="h-6 w-6 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Verification Requests</h3>
                  <p className="text-sm text-gray-600">Approve profile verification badges</p>
                </div>
              </div>
            </Link>

            <Link
              href="/admin/appeals"
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                <div className="bg-violet-100 rounded-lg p-3">
                  <Gavel className="h-6 w-6 text-violet-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Appeals Review</h3>
                  <p className="text-sm text-gray-600">Review and resolve user appeals</p>
                </div>
              </div>
            </Link>

          <Link
            href="/admin/users"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 rounded-lg p-3">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Manage Users</h3>
                <p className="text-sm text-gray-600">View and moderate users</p>
              </div>
            </div>
          </Link>

          <Link
            href="/admin/subscriptions"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 rounded-lg p-3">
                <Crown className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Subscriptions</h3>
                <p className="text-sm text-gray-600">Manage premium plans</p>
              </div>
            </div>
          </Link>

          <Link
            href="/admin/analytics"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 rounded-lg p-3">
                <BarChart3 className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Platform Analytics</h3>
                <p className="text-sm text-gray-600">View detailed metrics</p>
              </div>
            </div>
          </Link>

          <Link
            href="/admin/activity"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-indigo-100 rounded-lg p-3">
                <Clock className="h-6 w-6 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Activity Logs</h3>
                <p className="text-sm text-gray-600">Unified admin audit stream</p>
              </div>
            </div>
          </Link>

          <Link
            href="/admin/moderation"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 rounded-lg p-3">
                <AlertTriangle className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Content Moderation</h3>
                <p className="text-sm text-gray-600">Review flagged content</p>
              </div>
            </div>
          </Link>

          <Link
            href="/admin/moderation"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-green-100 rounded-lg p-3">
                <Settings className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Job Listings</h3>
                <p className="text-sm text-gray-600">Moderate job postings</p>
              </div>
            </div>
          </Link>

          <Link
            href="/admin/moderation/settings"
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className="bg-gray-100 rounded-lg p-3">
                <Settings className="h-6 w-6 text-gray-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Platform Settings</h3>
                <p className="text-sm text-gray-600">Configure platform</p>
              </div>
            </div>
          </Link>
        </div>
          </>
        )}
        {/* Feature Flags Section */}
        {activeSection === 'features' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
            <FeatureFlagsPanel />
          </div>
        )}
      </div>
    </div>
  )
}
