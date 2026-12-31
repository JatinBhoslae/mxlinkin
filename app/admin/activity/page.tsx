'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { isAdminSession } from '@/lib/admin-helpers'
import { Activity, Filter } from 'lucide-react'

interface ActivityLog {
  id: string
  source: 'moderation' | 'reports' | 'appeals' | 'ip-bans' | string
  action: string
  actor?: { name?: string | null; email?: string | null } | null
  targetType?: string | null
  targetId?: string | null
  details?: string | null
  createdAt: string
}

export default function AdminActivityPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('all')

  const loadLogs = async (selectedSource = source) => {
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/activity-logs?source=${selectedSource}&limit=100`)
      const data = await response.json()
      setLogs(data.logs || [])
    } catch (error) {
      console.error('Failed to fetch admin activity logs:', error)
      setLogs([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
      return
    }

    if (status === 'authenticated' && !isAdminSession(session)) {
      router.push('/')
      return
    }

    if (status === 'authenticated' && isAdminSession(session)) {
      void loadLogs()
    }
  }, [session, status, router])

  useEffect(() => {
    if (status === 'authenticated' && isAdminSession(session)) {
      void loadLogs(source)
    }
  }, [source])

  return (
    <div className="w-full py-6">
      <div className="max-w-6xl mx-auto px-4 space-y-4">
        <header className="bg-white rounded-lg border border-gray-200 p-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 inline-flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Admin Activity Logs
            </h1>
            <p className="text-sm text-gray-600 mt-1">Cross-source audit stream from moderation, reports, appeals, and IP bans.</p>
          </div>
          <Link href="/admin" className="text-sm font-semibold text-blue-700 hover:text-blue-800">
            Back to Admin
          </Link>
        </header>

        <section className="bg-white rounded-lg border border-gray-200 p-4">
          <label className="text-xs font-semibold text-gray-700 mb-1.5 block">Source</label>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded text-sm"
            >
              <option value="all">All</option>
              <option value="moderation">Moderation</option>
              <option value="reports">Reports</option>
              <option value="appeals">Appeals</option>
              <option value="ip-bans">IP bans</option>
            </select>
          </div>
        </section>

        <section className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-6 text-gray-600 text-sm">Loading activity logs...</div>
          ) : logs.length === 0 ? (
            <div className="p-6 text-gray-600 text-sm">No activity logs available.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {logs.map((log) => (
                <article key={log.id} className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{log.action}</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {log.source} · {log.actor?.name || log.actor?.email || 'system'}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500">{new Date(log.createdAt).toLocaleString()}</p>
                  </div>
                  {(log.targetType || log.targetId || log.details) && (
                    <div className="mt-2 text-xs text-gray-600 space-y-1">
                      {log.targetType && <p>Target type: {log.targetType}</p>}
                      {log.targetId && <p>Target id: {log.targetId}</p>}
                      {log.details && <p className="text-gray-700">{log.details}</p>}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
