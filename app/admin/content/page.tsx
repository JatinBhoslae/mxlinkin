'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { Filter, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'

interface ContentFlag {
  id: string
  reason: string
  contentType: string | null
  status: string
  createdAt: string
  reportedUser: { id: string; name: string | null; email: string | null } | null
  post: { id: string; content: string } | null
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-500/15 text-amber-400',
  REVIEWING: 'bg-blue-500/15 text-blue-400',
  RESOLVED: 'bg-emerald-500/15 text-emerald-400',
  DISMISSED: 'bg-slate-500/15 text-slate-400',
}

export default function ContentPage() {
  const [flags, setFlags] = useState<ContentFlag[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('PENDING')
  const [offset, setOffset] = useState(0)
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const limit = 25

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchFlags = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset), status })
      const r = await fetch('/api/admin/content-flags?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setFlags(d.flags ?? d.reports ?? [])
        setTotal(d.total ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, status])

  useEffect(() => { fetchFlags() }, [fetchFlags])

  const handleAction = async (flag: ContentFlag, action: string) => {
    try {
      const body: Record<string, string> = { action, reason: 'Content moderation: ' + flag.reason }
      if (flag.reportedUser?.id) body.targetUserId = flag.reportedUser.id
      if (flag.post?.id) body.postId = flag.post.id
      const r = await fetch('/api/admin/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (r.ok) { showToast(action.replace(/_/g, ' ') + ' applied') }
      else { showToast('Action failed', 'err') }
      fetchFlags()
    } catch { showToast('Error', 'err') }
  }

  const totalPages = Math.ceil(total / limit)
  const ACTIONS = [
    { label: 'Warn', value: 'WARN', cls: 'text-yellow-400' },
    { label: 'Remove', value: 'REMOVE_CONTENT', cls: 'text-orange-400' },
    { label: 'Dismiss', value: 'DISMISS', cls: 'text-slate-400' },
  ]

  return (
    <div className="space-y-5">
      {toast && (
        <div className={'fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-xl text-white ' + (toast.type === 'ok' ? 'bg-emerald-600' : 'bg-red-600')}>
          {toast.msg}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Content Flags</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} flagged items</p>
        </div>
        <button onClick={fetchFlags} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="flex gap-2 border-b border-white/[0.06]">
        {['PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED'].map(s => (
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
              {['Author', 'Content Preview', 'Reason', 'Type', 'Status', 'Date', 'Actions'].map(h => (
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
            ) : flags.length === 0 ? (
              <tr><td colSpan={7} className="py-16 text-center text-slate-500">No {status.toLowerCase()} content flags</td></tr>
            ) : flags.map(flag => (
              <tr key={flag.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <p className="text-white text-[13px] font-medium">{flag.reportedUser?.name ?? 'Deleted'}</p>
                  <p className="text-slate-500 text-[11px]">{flag.reportedUser?.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-400 text-[12px] max-w-[180px]">
                  <p className="italic truncate">{flag.post?.content ? '"' + flag.post.content.slice(0, 80) + '…"' : '—'}</p>
                </td>
                <td className="px-4 py-3 text-slate-300 text-[13px]">{flag.reason}</td>
                <td className="px-4 py-3 text-slate-400 text-[12px]">{flag.contentType ?? 'POST'}</td>
                <td className="px-4 py-3">
                  <span className={'px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (STATUS_COLORS[flag.status] ?? 'bg-slate-500/15 text-slate-400')}>{flag.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-500 text-[12px]">{new Date(flag.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {flag.status === 'PENDING' || flag.status === 'REVIEWING' ? (
                    <div className="flex flex-wrap gap-1">
                      {ACTIONS.map(a => (
                        <button key={a.value} onClick={() => handleAction(flag, a.value)}
                          className={'px-2 py-0.5 rounded text-[10px] font-semibold bg-white/5 hover:bg-white/10 ' + a.cls}>
                          {a.label}
                        </button>
                      ))}
                    </div>
                  ) : <span className="text-[11px] text-slate-600">—</span>}
                </td>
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
