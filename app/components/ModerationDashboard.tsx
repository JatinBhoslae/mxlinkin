"use client"

import { useModeratorReports } from '@/app/hooks/useModeration'
import { getModerationPriorityColor, getModerationStatusLabel, getReportReasonLabel } from '@/lib/admin-moderation-utils'
import { Flag, CheckCircle, Clock } from 'lucide-react'

export default function ModerationDashboard() {
  const { reports, stats, loading } = useModeratorReports({ limit: 50 })

  return (
    <div className="space-y-6">,
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-blue-500">
          <div className="text-sm text-gray-600">Total Reports</div>
          <div className="text-3xl font-bold text-gray-900">{stats.totalReports}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-yellow-500">
          <div className="text-sm text-gray-600">Pending</div>
          <div className="text-3xl font-bold text-yellow-600">{stats.pendingReports}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-green-500">
          <div className="text-sm text-gray-600">Resolved</div>
          <div className="text-3xl font-bold text-green-600">{stats.resolvedReports}</div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border-l-4 border-purple-500">
          <div className="text-sm text-gray-600">Avg Resolution</div>
          <div className="text-3xl font-bold text-purple-600">{stats.averageResolutionTime}h</div>
        </div>
      </div>

      {/* Reports List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Flag className="w-5 h-5" />
            Moderation Reports
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">ID</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Reason</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Priority</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">,
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    Loading reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    No reports found
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr key={report.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900 font-mono">{report.id.slice(0, 8)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{getReportReasonLabel(report.reason)}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white bg-${getModerationStatusLabel(report.status) === 'Pending' ? 'yellow' : 'green'}-600`}>,
                        {getModerationStatusLabel(report.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white bg-${getModerationPriorityColor(report.priority)}-600`}>,
                        {report.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">,
                      {new Date(report.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
