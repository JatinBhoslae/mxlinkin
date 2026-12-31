'use client'

import { useState, useEffect, useCallback } from 'react'
import { AlertCircle, CheckCircle, Trash2, Ban, Shield } from 'lucide-react'

interface ReportActor {
  id: string
  name: string | null
  email: string | null
}
interface ReportedContent {
  id: string
  reason: string
  description?: string | null
  contentType?: string | null
  reporter?: ReportActor | null
  reportedUser?: ReportActor | null
  status: 'PENDING' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED'
  createdAt?: string
}

interface User {
  id: string
  name: string | null
  email: string | null
  status: string
  suspendedUntil?: string | null
  suspensionReason?: string | null
  reportCount?: number
}

export function AdminModerationPanel() {
  const [activeTab, setActiveTab] = useState<'reports' | 'users' | 'settings'>('reports')
  const [reports, setReports] = useState<ReportedContent[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      if (activeTab === 'reports') {
        const response = await fetch('/api/admin/reports')
        const data = await response.json()
        setReports(data.reports || [])
      } else if (activeTab === 'users') {
        const response = await fetch('/api/admin/users')
        const data = await response.json()
        setUsers(data.users || [])
      }
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }, [activeTab])

  useEffect(() => {
    void fetchData()
  }, [fetchData])

  const handleApproveReport = async (reportId: string) => {
    try {
      const response = await fetch(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'RESOLVED' }),
      })
      if (response.ok) {
        setReports(reports.map((r) => (r.id === reportId ? { ...r, status: 'RESOLVED' } : r)))
      }
    } catch (error) {
      console.error('Failed to approve report:', error)
    }
  }

  const handleRejectReport = async (reportId: string) => {
    try {
      const response = await fetch(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DISMISSED' }),
      })
      if (response.ok) {
        setReports(reports.map((r) => (r.id === reportId ? { ...r, status: 'DISMISSED' } : r)))
      }
    } catch (error) {
      console.error('Failed to reject report:', error)
    }
  }

  const handleSuspendUser = async (userId: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSuspended: true }),
      })
      if (response.ok) {
        setUsers(users.map((u) => (u.id === userId ? { ...u, isSuspended: true } : u)))
      }
    } catch (error) {
      console.error('Failed to suspend user:', error)
    }
  }

  const handleUnsuspendUser = async (userId: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSuspended: false }),
      })
      if (response.ok) {
        setUsers(users.map((u) => (u.id === userId ? { ...u, isSuspended: false } : u)))
      }
    } catch (error) {
      console.error('Failed to unsuspend user:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Admin & Moderation</h1>
          <p className="text-gray-600 mt-2">Manage content, users, and platform settings</p>
        </div>
        <Shield className="w-12 h-12 text-blue-600 opacity-20" />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => {
              setActiveTab('reports')
            }}
            className={`px-6 py-4 font-medium ${
              activeTab === 'reports'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <AlertCircle className="w-4 h-4 inline mr-2" />
            Reported Content ({reports.filter((r) => r.status === 'PENDING').length})
          </button>
          <button
            onClick={() => {
              setActiveTab('users')
            }}
            className={`px-6 py-4 font-medium ${
              activeTab === 'users'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Ban className="w-4 h-4 inline mr-2" />
            User Management
          </button>
          <button
            onClick={() => {
              setActiveTab('settings')
            }}
            className={`px-6 py-4 font-medium ${
              activeTab === 'settings'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Shield className="w-4 h-4 inline mr-2" />
            Settings
          </button>
        </div>

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="p-6">
            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-gray-100 h-20 rounded"></div>
                ))}
              </div>
            ) : reports.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No reported content</p>
            ) : (
              <div className="space-y-4">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-semibold text-gray-900">{report.reason}</p>
                        <p className="text-sm text-gray-600">Reported by: {report.reporter?.name || report.reporter?.email || 'Unknown'}</p>
                        <p className="text-sm text-gray-600">User: {report.reportedUser?.name || report.reportedUser?.email || 'Unknown'}</p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          report.status === 'PENDING'
                            ? 'bg-yellow-100 text-yellow-800'
                            : report.status === 'RESOLVED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {report.status}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded p-3 mb-4">
                      <p className="text-sm text-gray-700 line-clamp-2">{report.description || "No description"}</p>
                    </div>

                    {report.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApproveReport(report.id)}
                          className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center gap-2"
                        >
                          <Trash2 className="w-4 h-4" />
                          Remove Content
                        </button>
                        <button
                          onClick={() => handleRejectReport(report.id)}
                          className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Allow Content
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="p-6">
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-gray-100 h-16 rounded"></div>
                ))}
              </div>
            ) : users.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No users found</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Name</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Email</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Reports</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-900">{user.name}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.reportCount ?? 0}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              (user.status === 'SUSPENDED' || user.status === 'BANNED')
                                ? 'bg-red-100 text-red-800'
                                : 'bg-green-100 text-green-800'
                            }`}
                          >
                            {(user.status === 'SUSPENDED' || user.status === 'BANNED') ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() =>
                              (user.status === 'SUSPENDED' || user.status === 'BANNED')
                                ? handleUnsuspendUser(user.id)
                                : handleSuspendUser(user.id)
                            }
                            className={`px-3 py-1 rounded text-sm font-medium ${
                              (user.status === 'SUSPENDED' || user.status === 'BANNED')
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-red-100 text-red-700 hover:bg-red-200'
                            }`}
                          >
                            {(user.status === 'SUSPENDED' || user.status === 'BANNED') ? 'Unsuspend' : 'Suspend'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="p-6">
            <div className="space-y-6 max-w-2xl">
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-2">Content Moderation</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Automatic detection and removal of inappropriate content
                </p>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    defaultChecked={true}
                    className="w-4 h-4 rounded"
                  />
                  <label className="text-sm text-gray-700">Enable AI-powered content moderation</label>
                </div>
              </div>

              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-2">Report Handling</h3>
                <p className="text-sm text-gray-600 mb-4">Configure how reports are processed</p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      defaultChecked={true}
                      className="w-4 h-4 rounded"
                    />
                    <label className="text-sm text-gray-700">Auto-suspend after 5 reports</label>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      defaultChecked={true}
                      className="w-4 h-4 rounded"
                    />
                    <label className="text-sm text-gray-700">Notify user on report action</label>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
