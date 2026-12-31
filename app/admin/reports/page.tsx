'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { Search, Filter, ChevronLeft, ChevronRight, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'

interface Report {
  id: string
  reason: string
  description: string | null
  status: string
  createdAt: string
  reporter: { id: string; name: string | null; email: string | null } | null
  reportedUser: { id: string; name: string | null; email: string | null } | null
  post: { id: string; content: string } | null
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-500/15 text-amber-400',
  REVIEWING: 'bg-blue-500/15 text-blue-400',
  RESOLVED: 'bg-emerald-500/15 text-emerald-400',
  DISMISSED: 'bg-slate-500/15 text-slate-400',
}

const ACTIONS = [
  { label: 'Warn User', value: 'WARN', cls: 'text-yellow-400' },
  { label: 'Remove Content', value: 'REMOVE_CONTENT', cls: 'text-orange-400' },
  { label: 'Suspend', value: 'SUSPEND_USER', cls: 'text-amber-400' },
  { label: 'Ban', value: 'BAN_USER', cls: 'text-red-400' },
  { label: 'Dismiss', value: 'DISMISS', cls: 'text-slate-400' },
]

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('PENDING')
  const [offset, setOffset] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const limit = 25

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchReports = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset), status })
      const r = await fetch('/api/admin/reports?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setReports(d.reports ?? [])
        setTotal(d.total ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, status])

  useEffect(() => { fetchReports() }, [fetchReports])

  const handleAction = async (report: Report, action: string) => {
    const targetId = report.reportedUser?.id
    if (!targetId && action !== 'REMOVE_CONTENT' && action !== 'DISMISS') {
      showToast('No target user for this action', 'err')
      return
    }
    try {
      const body: Record<string, string> = { action, reason: 'Moderation: ' + report.reason }
      if (targetId) body.targetUserId = targetId
      if (report.post?.id) body.postId = report.post.id
      const r = await fetch('/api/admin/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (r.ok) { showToast(action.replace(/_/g, ' ') + ' applied') }
      else { showToast('Action failed', 'err') }
      fetchReports()
    } catch { showToast('Error', 'err') }
  }

  const statusTabs = ['PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED']
  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-5">
      {toast && (
        <div className={'fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-xl text-white ' + (toast.type === 'ok' ? 'bg-emerald-600' : 'bg-red-600')}>
          {toast.msg}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Reports Queue</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} reports</p>
        </div>
        <button onClick={fetchReports} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] transition-colors">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="flex gap-2 border-b border-white/[0.06] pb-0">
        {statusTabs.map(s => (
          <button key={s} onClick={() => { setStatus(s); setOffset(0) }}
            className={'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ' +
              (status === s ? 'border-blue-500 text-white' : 'border-transparent text-slate-500 hover:text-slate-300')}>
            {s}
          </button>
        ))}
      </div>

      <div className="bg-[#0a0f1a] border border-white/[0.07] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {['', 'Reported User', 'Reason', 'Reporter', 'Date', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="py-16 text-center text-slate-500">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />Loading
                </div>
              </td></tr>
            ) : reports.length === 0 ? (
              <tr><td colSpan={7} className="py-16 text-center text-slate-500">No {status.toLowerCase()} reports</td></tr>
            ) : reports.map(report => (
              <>
                <tr key={report.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <button onClick={() => setExpandedId(expandedId === report.id ? null : report.id)}
                      className="h-6 w-6 rounded flex items-center justify-center bg-white/5 hover:bg-white/10">
                      {expandedId === report.id ? <ChevronUp className="h-3.5 w-3.5 text-slate-400" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-white text-[13px]">{report.reportedUser?.name ?? 'Deleted'}<br/><span className="text-slate-500 text-[11px]">{report.reportedUser?.email}</span></td>
                  <td className="px-4 py-3 text-slate-300 text-[13px] max-w-[160px] truncate">{report.reason}</td>
                  <td className="px-4 py-3 text-slate-400 text-[12px]">{report.reporter?.name ?? 'Anonymous'}</td>
                  <td className="px-4 py-3 text-slate-500 text-[12px]">{new Date(report.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <span className={'px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (STATUS_COLORS[report.status] ?? 'bg-slate-500/15 text-slate-400')}>{report.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {report.status === 'PENDING' || report.status === 'REVIEWING' ? (
                      <div className="flex flex-wrap gap-1">
                        {ACTIONS.map(a => (
                          <button key={a.value} onClick={() => handleAction(report, a.value)}
                            className={'px-2 py-0.5 rounded text-[10px] font-semibold bg-white/5 hover:bg-white/10 ' + a.cls}>
                            {a.label}
                          </button>
                        ))}
                      </div>
                    ) : <span className="text-[11px] text-slate-600">—</span>}
                  </td>
                </tr>
                {expandedId === report.id && (
                  <tr key={report.id + '-exp'} className="bg-white/[0.015] border-b border-white/[0.04]">
                    <td colSpan={7} className="px-8 py-4">
                      <div className="space-y-2">
                        {report.description && (
                          <div><span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Description</span>
                            <p className="text-slate-300 text-[13px] mt-1">{report.description}</p>
                          </div>
                        )}
                        {report.post && (
                          <div><span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Reported Post</span>
                            <p className="text-slate-400 text-[12px] mt-1 italic">&quot;{report.post.content.slice(0, 300)}&quot;</p>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-[12px] text-slate-500">Showing {offset + 1}–{Math.min(offset + limit, total)} of {total.toLocaleString()}</p>
        <div className="flex items-center gap-2">
          <button onClick={() => setOffset(Math.max(0, offset - limit))} disabled={offset === 0}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] disabled:opacity-40 transition-colors">
            <ChevronLeft className="h-4 w-4 text-slate-400" />
          </button>
          <span className="text-[12px] text-slate-400 px-2">{Math.floor(offset / limit) + 1} / {totalPages || 1}</span>
          <button onClick={() => setOffset(offset + limit)} disabled={offset + limit >= total}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] disabled:opacity-40 transition-colors">
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  )
}
