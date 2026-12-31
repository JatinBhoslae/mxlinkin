"use client"

import { useAppeals } from '@/app/hooks/useModeration'
import { getModerationStatusLabel } from '@/lib/admin-moderation-utils'
import { AlertCircle } from 'lucide-react'

export default function AppealManagement() {
  const { appeals, loading, reviewAppeal } = useAppeals()

  const handleApprove = async (appealId: string) => {
    await reviewAppeal(appealId, true, 'Appeal approved - action reversed')
  }

  const handleReject = async (appealId: string) => {
    await reviewAppeal(appealId, false, 'Appeal rejected - action upheld')
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          User Appeals
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">User ID</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Reason</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">,
            {loading ? (
              <tr>
                <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                  Loading appeals...
                </td>
              </tr>
            ) : appeals.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                  No appeals to review
                </td>
              </tr>
            ) : (
              appeals.map((appeal) => (
                <tr key={appeal.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900 font-mono">{appeal.userId.slice(0, 8)}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{appeal.reason}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${appeal.status === 'pending' ? 'bg-yellow-600' : appeal.status === 'approved' ? 'bg-green-600' : 'bg-red-600'}`}>,
                      {getModerationStatusLabel(appeal.status as any)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm space-x-2">,
                    {appeal.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(appeal.id)}
                          className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(appeal.id)}
                          className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
