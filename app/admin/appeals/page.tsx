'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, CheckCircle, XCircle } from 'lucide-react'

interface Appeal {
  id: string
  reason: string
  status: string
  adminNote: string | null
  createdAt: string
  resolvedAt: string | null
  user: { id: string; name: string | null; email: string | null } | null
  resolvedBy: { name: string | null } | null
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-500/15 text-amber-400',
  APPROVED: 'bg-emerald-500/15 text-emerald-400',
  REJECTED: 'bg-red-500/15 text-red-400',
}

export default function AppealsPage() {
  const [appeals, setAppeals] = useState<Appeal[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('PENDING')
  const [offset, setOffset] = useState(0)
  const [noteFor, setNoteFor] = useState<string | null>(null)
  const [noteText, setNoteText] = useState('')
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const limit = 25

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchAppeals = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset), status })
      const r = await fetch('/api/admin/appeals?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setAppeals(d.appeals ?? [])
        setTotal(d.total ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, status])

  useEffect(() => { fetchAppeals() }, [fetchAppeals])

  const decide = async (appealId: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      const r = await fetch('/api/admin/appeals', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appealId, status: decision, adminNote: noteText }),
      })
      if (r.ok) { showToast('Appeal ' + decision.toLowerCase()); setNoteFor(null); setNoteText('') }
      else { showToast('Failed', 'err') }
      fetchAppeals()
    } catch { showToast('Error', 'err') }
  }

  const statusTabs = ['PENDING', 'APPROVED', 'REJECTED']
  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-5">
      {toast && (
        <div className={'fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-xl text-white ' + (toast.type === 'ok' ? 'bg-emerald-600' : 'bg-red-600')}>
          {toast.msg}
        </div>
      )}
      {noteFor && (
        <div className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center">
          <div className="w-[480px] bg-[#0d1117] border border-white/10 rounded-2xl p-6 shadow-2xl">
            <h3 className="text-white font-semibold mb-3">Add note (optional)</h3>
            <textarea value={noteText} onChange={e => setNoteText(e.target.value)}
              placeholder="Admin note visible to user..." rows={4}
              className="w-full bg-[#0a0f1a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 outline-none resize-none" />
            <div className="flex gap-3 mt-4">
              <button onClick={() => decide(noteFor, 'APPROVED')}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">Approve</button>
              <button onClick={() => decide(noteFor, 'REJECTED')}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold">Reject</button>
              <button onClick={() => { setNoteFor(null); setNoteText('') }}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-semibold">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Appeals</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} appeals</p>
        </div>
        <button onClick={fetchAppeals} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] transition-colors">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="flex gap-2 border-b border-white/[0.06]">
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
              {['User', 'Reason', 'Status', 'Submitted', 'Resolved By', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="py-16 text-center text-slate-500">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />Loading
                </div>
              </td></tr>
            ) : appeals.length === 0 ? (
              <tr><td colSpan={6} className="py-16 text-center text-slate-500">No {status.toLowerCase()} appeals</td></tr>
            ) : appeals.map(appeal => (
              <tr key={appeal.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                <td className="px-4 py-3">
                  <p className="text-white text-[13px] font-medium">{appeal.user?.name ?? 'Deleted'}</p>
                  <p className="text-slate-500 text-[11px]">{appeal.user?.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-300 text-[13px] max-w-[200px]">
                  <p className="line-clamp-2">{appeal.reason}</p>
                  {appeal.adminNote && <p className="text-slate-500 text-[11px] mt-1 italic">Note: {appeal.adminNote}</p>}
                </td>
                <td className="px-4 py-3">
                  <span className={'px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (STATUS_COLORS[appeal.status] ?? 'bg-slate-500/15 text-slate-400')}>{appeal.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-500 text-[12px]">{new Date(appeal.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-slate-400 text-[12px]">{appeal.resolvedBy?.name ?? '—'}</td>
                <td className="px-4 py-3">
                  {appeal.status === 'PENDING' ? (
                    <button onClick={() => setNoteFor(appeal.id)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-300 text-[11px] font-semibold hover:bg-blue-600/30">
                      Review
                    </button>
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
