'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { Filter, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'

interface LogEntry {
  id: string
  action: string
  reason: string | null
  createdAt: string
  admin: { name: string | null; email: string | null } | null
  targetUser: { name: string | null; email: string | null } | null
}

const ACTION_COLORS: Record<string, string> = {
  WARN: 'bg-yellow-500/15 text-yellow-400',
  SUSPEND_USER: 'bg-amber-500/15 text-amber-400',
  UNSUSPEND_USER: 'bg-emerald-500/15 text-emerald-400',
  BAN_USER: 'bg-red-500/15 text-red-400',
  UNBAN_USER: 'bg-teal-500/15 text-teal-400',
  REMOVE_CONTENT: 'bg-orange-500/15 text-orange-400',
  DISMISS: 'bg-slate-500/15 text-slate-400',
}

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState('all')
  const [offset, setOffset] = useState(0)
  const limit = 30

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset) })
      if (action !== 'all') p.set('action', action)
      const r = await fetch('/api/admin/actions?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setLogs(d.actions ?? d.logs ?? [])
        setTotal(d.total ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, action])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Activity Logs</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} moderation actions</p>
        </div>
        <button onClick={fetchLogs} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="flex items-center gap-2 bg-[#0a0f1a] border border-white/[0.07] rounded-lg px-3 py-2 w-fit">
        <Filter className="h-4 w-4 text-slate-500" />
        <select value={action} onChange={e => { setAction(e.target.value); setOffset(0) }} className="bg-transparent text-sm text-white outline-none">
          <option value="all">All actions</option>
          <option value="WARN">Warn</option>
          <option value="SUSPEND_USER">Suspend</option>
          <option value="UNSUSPEND_USER">Unsuspend</option>
          <option value="BAN_USER">Ban</option>
          <option value="UNBAN_USER">Unban</option>
          <option value="REMOVE_CONTENT">Remove Content</option>
          <option value="DISMISS">Dismiss</option>
        </select>
      </div>

      <div className="bg-[#0a0f1a] border border-white/[0.07] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {['Action', 'Target User', 'Admin', 'Reason', 'Date'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="py-16 text-center text-slate-500">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />Loading
                </div>
              </td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={5} className="py-16 text-center text-slate-500">No log entries found</td></tr>
            ) : logs.map(log => (
              <tr key={log.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <span className={'px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (ACTION_COLORS[log.action] ?? 'bg-slate-500/15 text-slate-400')}>{log.action.replace(/_/g, ' ')}</span>
                </td>
                <td className="px-4 py-3">
                  <p className="text-white text-[13px]">{log.targetUser?.name ?? '—'}</p>
                  <p className="text-slate-500 text-[11px]">{log.targetUser?.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-400 text-[12px]">{log.admin?.name ?? 'System'}</td>
                <td className="px-4 py-3 text-slate-400 text-[12px] max-w-[200px] truncate">{log.reason ?? '—'}</td>
                <td className="px-4 py-3 text-slate-500 text-[12px]">{new Date(log.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-[12px] text-slate-500">Showing {offset + 1}–{Math.min(offset + limit, total)} of {total.toLocaleString()}</p>
        <div className="flex items-center gap-2">
          <button onClick={() => setOffset(Math.max(0, offset - limit))} disabled={offset === 0}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] disabled:opacity-40">
            <ChevronLeft className="h-4 w-4 text-slate-400" />
          </button>
          <span className="text-[12px] text-slate-400 px-2">{Math.floor(offset / limit) + 1} / {totalPages || 1}</span>
          <button onClick={() => setOffset(offset + limit)} disabled={offset + limit >= total}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] disabled:opacity-40">
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  )
}
