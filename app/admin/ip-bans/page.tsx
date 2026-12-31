'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { Plus, RefreshCw, Trash2, ShieldBan, Clock, Infinity as InfinityIcon } from 'lucide-react'

interface Ban {
  id: string
  ipAddress: string
  reason: string
  isPermanent: boolean
  expiresAt: string | null
  createdAt: string
  bannedBy: { id: string; name: string | null; email: string | null } | null
}

export default function IpBansPage() {
  const [bans, setBans] = useState<Ban[]>([])
  const [loading, setLoading] = useState(true)
  const [activeOnly, setActiveOnly] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [ip, setIp] = useState('')
  const [reason, setReason] = useState('')
  const [permanent, setPermanent] = useState(false)
  const [days, setDays] = useState(7)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchBans = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch('/api/admin/ip-bans' + (activeOnly ? '?activeOnly=true' : ''))
      if (r.ok) setBans(await r.json())
    } finally {
      setLoading(false)
    }
  }, [activeOnly])

  useEffect(() => { fetchBans() }, [fetchBans])

  const createBan = async () => {
    setSaving(true)
    setError(null)
    try {
      const body: Record<string, unknown> = { ipAddress: ip.trim(), reason: reason.trim() || 'No reason provided' }
      if (permanent) body.isPermanent = true
      else body.expiresAt = new Date(Date.now() + days * 86400000).toISOString()
      const r = await fetch('/api/admin/ip-bans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!r.ok) {
        const d = await r.json().catch(() => ({}))
        setError(d.error || 'Failed to create ban')
        return
      }
      setFormOpen(false)
      setIp('')
      setReason('')
      setPermanent(false)
      setDays(7)
      await fetchBans()
    } finally {
      setSaving(false)
    }
  }

  const removeBan = async (id: string) => {
    if (!confirm('Remove this IP ban?')) return
    const r = await fetch(`/api/admin/ip-bans/${id}`, { method: 'DELETE' })
    if (r.ok) await fetchBans()
  }

  const isExpired = (b: Ban) => !b.isPermanent && b.expiresAt && new Date(b.expiresAt) < new Date()

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">IP Bans</h1>
          <p className="text-sm text-slate-500 mt-0.5">{bans.length} records{activeOnly ? ' · active only' : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-400 px-3 h-9 rounded-lg bg-white/5 border border-white/[0.06]">
            <input type="checkbox" checked={activeOnly} onChange={e => setActiveOnly(e.target.checked)} className="accent-indigo-500" />
            Active only
          </label>
          <button onClick={fetchBans} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
            <RefreshCw className={'h-4 w-4 text-slate-400 ' + (loading ? 'animate-spin' : '')} />
          </button>
          <button onClick={() => setFormOpen(!formOpen)} className="h-9 rounded-lg bg-indigo-500 hover:bg-indigo-400 px-3 text-sm font-medium text-white flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> New Ban
          </button>
        </div>
      </div>

      {formOpen && (
        <div className="rounded-xl border border-white/[0.08] bg-slate-900/60 p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-slate-400">IP Address</span>
              <input value={ip} onChange={e => setIp(e.target.value)} placeholder="203.0.113.45"
                className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white font-mono focus:outline-none" />
            </label>
            <label className="block">
              <span className="text-xs text-slate-400">Reason</span>
              <input value={reason} onChange={e => setReason(e.target.value)} placeholder="Spam abuse from this IP"
                className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none" />
            </label>
          </div>
          <div className="flex items-center gap-5">
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input type="checkbox" checked={permanent} onChange={e => setPermanent(e.target.checked)} className="accent-red-500" />
              Permanent
            </label>
            {!permanent && (
              <label className="flex items-center gap-2 text-sm text-slate-300">
                Expires in
                <input type="number" min="1" value={days} onChange={e => setDays(parseInt(e.target.value) || 1)}
                  className="w-16 rounded-lg bg-white/5 border border-white/[0.08] px-2 py-1 text-sm text-white focus:outline-none" />
                days
              </label>
            )}
            <button onClick={createBan} disabled={saving || !ip.trim()} className="ml-auto h-9 px-4 rounded-lg bg-red-500 hover:bg-red-400 text-sm font-medium text-white disabled:opacity-50">
              {saving ? 'Banning...' : 'Create Ban'}
            </button>
          </div>
          {error && <p className="text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}
        </div>
      )}

      <div className="rounded-xl border border-white/[0.08] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-slate-400 text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-4 py-3 font-medium">IP Address</th>
              <th className="text-left px-4 py-3 font-medium">Reason</th>
              <th className="text-left px-4 py-3 font-medium">Type</th>
              <th className="text-left px-4 py-3 font-medium">Expires</th>
              <th className="text-left px-4 py-3 font-medium">Banned By</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {bans.map(b => (
              <tr key={b.id} className={isExpired(b) ? 'opacity-50' : ''}>
                <td className="px-4 py-3 font-mono text-white">{b.ipAddress}</td>
                <td className="px-4 py-3 text-slate-400">{b.reason}</td>
                <td className="px-4 py-3">
                  {b.isPermanent ? (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-red-500/15 text-red-400"><InfinityIcon className="h-3 w-3" /> PERMANENT</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-400"><Clock className="h-3 w-3" /> TEMPORARY</span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-400 text-xs">
                  {b.isPermanent ? '—' : b.expiresAt ? new Date(b.expiresAt).toLocaleDateString() + ' ' + new Date(b.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                </td>
                <td className="px-4 py-3 text-slate-400 text-xs">{b.bannedBy?.name || b.bannedBy?.email || 'System'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => removeBan(b.id)} className="h-7 w-7 rounded-md bg-white/5 hover:bg-red-500/20 inline-flex items-center justify-center">
                    <Trash2 className="h-3.5 w-3.5 text-red-400" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && bans.length === 0 && (
          <div className="text-center py-14 text-slate-500 text-sm flex flex-col items-center gap-2">
            <ShieldBan className="h-8 w-8 text-slate-600" />
            No IP bans {activeOnly ? 'active' : 'recorded'}.
          </div>
        )}
      </div>
    </div>
  )
}
