"use client"

import { useAdminActivityLog } from '@/app/hooks/useModeration'
import { Activity } from 'lucide-react'

export default function AdminActivityLog() {
  const { logs, loading } = useAdminActivityLog(50)

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Activity Log
        </h2>
      </div>
      <div className="max-h-96 overflow-y-auto">
        <div className="divide-y divide-gray-200">,
          {loading ? (
            <div className="p-6 text-center text-gray-500">Loading activity logs...</div>
          ) : logs.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No activity found</div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{log.action}</p>
                    <p className="text-xs text-gray-600 mt-1">,
                      {log.targetType}: {log.targetId.slice(0, 8)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">,
                      {new Date(log.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
