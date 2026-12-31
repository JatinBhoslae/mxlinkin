'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { BadgeCheck, XCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'

interface VerificationRequest {
  id: string
  documentType: string | null
  notes: string | null
  status: string
  createdAt: string
  user: { id: string; name: string | null; email: string | null; image: string | null } | null
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-500/15 text-amber-400',
  APPROVED: 'bg-emerald-500/15 text-emerald-400',
  REJECTED: 'bg-red-500/15 text-red-400',
}

export default function VerificationPage() {
  const [requests, setRequests] = useState<VerificationRequest[]>([])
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

  const fetchRequests = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset), status })
      const r = await fetch('/api/admin/verification-requests?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setRequests(d.requests ?? d.verificationRequests ?? [])
        setTotal(d.total ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, status])

  useEffect(() => { fetchRequests() }, [fetchRequests])

  const decide = async (requestId: string, decision: 'APPROVED' | 'REJECTED') => {
    try {
      const r = await fetch('/api/admin/verification-requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, status: decision }),
      })
      if (r.ok) { showToast('Request ' + decision.toLowerCase()) }
      else { showToast('Failed', 'err') }
      fetchRequests()
    } catch { showToast('Error', 'err') }
  }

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
          <h1 className="text-xl font-bold text-white">Verification Requests</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} requests</p>
        </div>
        <button onClick={fetchRequests} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="flex gap-2 border-b border-white/[0.06]">
        {['PENDING', 'APPROVED', 'REJECTED'].map(s => (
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
              {['User', 'Document Type', 'Notes', 'Status', 'Submitted', 'Actions'].map(h => (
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
            ) : requests.length === 0 ? (
              <tr><td colSpan={6} className="py-16 text-center text-slate-500">No {status.toLowerCase()} requests</td></tr>
            ) : requests.map(req => (
              <tr key={req.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden">
                      {req.user?.image ? <img src={req.user.image} alt="" className="h-full w-full object-cover" /> : (req.user?.name?.[0] ?? '?')}
                    </div>
                    <div>
                      <p className="text-white font-medium text-[13px]">{req.user?.name ?? 'Deleted'}</p>
                      <p className="text-slate-500 text-[11px]">{req.user?.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-300 text-[13px]">{req.documentType ?? '—'}</td>
                <td className="px-4 py-3 text-slate-400 text-[12px] max-w-[200px] truncate">{req.notes ?? '—'}</td>
                <td className="px-4 py-3">
                  <span className={'px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (STATUS_COLORS[req.status] ?? 'bg-slate-500/15 text-slate-400')}>{req.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-500 text-[12px]">{new Date(req.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {req.status === 'PENDING' ? (
                    <div className="flex gap-2">
                      <button onClick={() => decide(req.id, 'APPROVED')}
                        className="h-7 px-3 rounded-lg bg-emerald-600/20 text-emerald-400 text-[11px] font-semibold hover:bg-emerald-600/30 flex items-center gap-1.5">
                        <BadgeCheck className="h-3.5 w-3.5" />Approve
                      </button>
                      <button onClick={() => decide(req.id, 'REJECTED')}
                        className="h-7 px-3 rounded-lg bg-red-600/20 text-red-400 text-[11px] font-semibold hover:bg-red-600/30 flex items-center gap-1.5">
                        <XCircle className="h-3.5 w-3.5" />Deny
                      </button>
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
