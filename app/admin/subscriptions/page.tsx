'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { Filter, ChevronLeft, ChevronRight, RefreshCw, Crown } from 'lucide-react'

interface Sub {
  id: string
  tier: string
  status: string
  startDate: string
  endDate: string | null
  user: { id: string; name: string | null; email: string | null } | null
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-emerald-500/15 text-emerald-400',
  CANCELLED: 'bg-red-500/15 text-red-400',
  EXPIRED: 'bg-slate-500/15 text-slate-400',
  TRIAL: 'bg-blue-500/15 text-blue-400',
}

const TIER_COLORS: Record<string, string> = {
  FREE: 'text-slate-400',
  PREMIUM: 'text-yellow-400',
  BUSINESS: 'text-purple-400',
  RECRUITER_LITE: 'text-orange-400',
  SALES_NAVIGATOR: 'text-teal-400',
}

export default function SubscriptionsPage() {
  const [subs, setSubs] = useState<Sub[]>([])
  const [total, setTotal] = useState(0)
  const [activePremium, setActivePremium] = useState(0)
  const [cancelling, setCancelling] = useState(0)
  const [loading, setLoading] = useState(true)
  const [tier, setTier] = useState('all')
  const [status, setStatus] = useState('all')
  const [offset, setOffset] = useState(0)
  const limit = 25

  const fetchSubs = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset) })
      if (tier !== 'all') p.set('tier', tier)
      if (status !== 'all') p.set('status', status)
      const r = await fetch('/api/admin/subscriptions?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setSubs(d.subscriptions ?? [])
        setTotal(d.total ?? 0)
        setActivePremium(d.activePremium ?? 0)
        setCancelling(d.cancelling ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, tier, status])

  useEffect(() => { fetchSubs() }, [fetchSubs])

  const totalPages = Math.ceil(total / limit)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Subscriptions</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} records</p>
        </div>
        <button onClick={fetchSubs} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Records', value: total, color: 'text-white' },
          { label: 'Active Premium', value: activePremium, color: 'text-yellow-400' },
          { label: 'Cancelling', value: cancelling, color: 'text-red-400' },
        ].map(k => (
          <div key={k.label} className="bg-[#0a0f1a] border border-white/[0.07] rounded-xl px-5 py-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">{k.label}</p>
            <p className={'text-2xl font-bold mt-1 ' + k.color}>{k.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <div className="flex items-center gap-2 bg-[#0a0f1a] border border-white/[0.07] rounded-lg px-3 py-2">
          <Crown className="h-4 w-4 text-slate-500" />
          <select value={tier} onChange={e => { setTier(e.target.value); setOffset(0) }} className="bg-transparent text-sm text-white outline-none">
            <option value="all">All tiers</option>
            <option value="PREMIUM">Premium</option>
            <option value="BUSINESS">Business</option>
            <option value="RECRUITER_LITE">Recruiter Lite</option>
            <option value="SALES_NAVIGATOR">Sales Navigator</option>
          </select>
        </div>
        <div className="flex items-center gap-2 bg-[#0a0f1a] border border-white/[0.07] rounded-lg px-3 py-2">
          <Filter className="h-4 w-4 text-slate-500" />
          <select value={status} onChange={e => { setStatus(e.target.value); setOffset(0) }} className="bg-transparent text-sm text-white outline-none">
            <option value="all">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="EXPIRED">Expired</option>
            <option value="TRIAL">Trial</option>
          </select>
        </div>
      </div>

      <div className="bg-[#0a0f1a] border border-white/[0.07] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {['User', 'Tier', 'Status', 'Start', 'End'].map(h => (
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
            ) : subs.length === 0 ? (
              <tr><td colSpan={5} className="py-16 text-center text-slate-500">No subscriptions found</td></tr>
            ) : subs.map(sub => (
              <tr key={sub.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <p className="text-white text-[13px] font-medium">{sub.user?.name ?? 'Deleted'}</p>
                  <p className="text-slate-500 text-[11px]">{sub.user?.email}</p>
                </td>
                <td className="px-4 py-3">
                  <span className={'text-[12px] font-semibold ' + (TIER_COLORS[sub.tier] ?? 'text-slate-400')}>{sub.tier}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={'px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (STATUS_COLORS[sub.status] ?? 'bg-slate-500/15 text-slate-400')}>{sub.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-400 text-[12px]">{new Date(sub.startDate).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-slate-400 text-[12px]">{sub.endDate ? new Date(sub.endDate).toLocaleDateString() : '—'}</td>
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
