'use client'
export const dynamic = 'force-dynamic'
import { useState } from 'react'
import { Award, RefreshCw, ShieldOff, BadgeCheck } from 'lucide-react'

const CATALOG = [
  { name: 'Profile Verified', type: 'VERIFICATION', description: 'Email and identity verified' },
  { name: 'Email Verified', type: 'VERIFICATION', description: 'Email address verified' },
  { name: 'Phone Verified', type: 'VERIFICATION', description: 'Phone number verified' },
  { name: 'Top Connector', type: 'ACHIEVEMENT', description: 'Over 500 connections' },
  { name: 'Content Creator', type: 'ACHIEVEMENT', description: 'Posted 50+ times' },
  { name: 'Course Enthusiast', type: 'ACHIEVEMENT', description: 'Completed 5+ courses' },
  { name: 'Community Champion', type: 'ACHIEVEMENT', description: 'Active community contributor' },
]

export default function BadgesPage() {
  const [email, setEmail] = useState('')
  const [badgeName, setBadgeName] = useState(CATALOG[0].name)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const act = async (method: 'POST' | 'DELETE') => {
    setBusy(true)
    setMsg(null)
    try {
      // Look up user by email first
      const look = await fetch('/api/admin/users?search=' + encodeURIComponent(email.trim()) + '&limit=5')
      if (!look.ok) { setMsg({ ok: false, text: 'User search failed' }); return }
      const d = await look.json()
      const users = d.users ?? []
      const target = users.find((u: { email: string }) => u.email?.toLowerCase() === email.trim().toLowerCase())
      if (!target) { setMsg({ ok: false, text: 'No user found with that email' }); return }
      const r = await fetch('/api/admin/badges/manage', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: target.id, badgeName, reason: reason || (method === 'POST' ? 'Awarded by admin' : 'Revoked by admin') }),
      })
      if (!r.ok) {
        const e = await r.json().catch(() => ({}))
        setMsg({ ok: false, text: e.error || 'Action failed' })
        return
      }
      setMsg({ ok: true, text: (method === 'POST' ? 'Awarded' : 'Revoked') + ' "' + badgeName + '" for ' + email })
      setReason('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Badges</h1>
        <p className="text-sm text-slate-500 mt-0.5">Award or revoke profile badges for any user</p>
      </div>

      <div className="rounded-xl border border-white/[0.08] bg-slate-900/60 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs text-slate-400">User Email</span>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="user@example.com"
              className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none" />
          </label>
          <label className="block">
            <span className="text-xs text-slate-400">Badge</span>
            <select value={badgeName} onChange={e => setBadgeName(e.target.value)}
              className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none">
              {CATALOG.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-slate-400">Reason (optional)</span>
            <input value={reason} onChange={e => setReason(e.target.value)} placeholder="Manually awarded"
              className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none" />
          </label>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => act('POST')} disabled={busy || !email.trim()} className="h-9 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-sm font-medium text-white disabled:opacity-50 flex items-center gap-1.5">
            <Award className="h-4 w-4" /> Award
          </button>
          <button onClick={() => act('DELETE')} disabled={busy || !email.trim()} className="h-9 px-4 rounded-lg bg-red-500/80 hover:bg-red-500 text-sm font-medium text-white disabled:opacity-50 flex items-center gap-1.5">
            <ShieldOff className="h-4 w-4" /> Revoke
          </button>
          {msg && (
            <span className={'text-sm ' + (msg.ok ? 'text-emerald-400' : 'text-red-400')}>{msg.text}</span>
          )}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-slate-300 mb-3">Badge Catalog</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {CATALOG.map(b => (
            <div key={b.name} className="rounded-xl border border-white/[0.08] bg-slate-900/60 p-4">
              <div className="flex items-center gap-2">
                <BadgeCheck className={'h-4 w-4 ' + (b.type === 'VERIFICATION' ? 'text-sky-400' : 'text-amber-400')} />
                <h3 className="text-sm font-semibold text-white">{b.name}</h3>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">{b.description}</p>
              <span className={'mt-2 inline-block text-[10px] px-1.5 py-0.5 rounded ' + (b.type === 'VERIFICATION' ? 'bg-sky-500/15 text-sky-400' : 'bg-amber-500/15 text-amber-400')}>
                {b.type}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
