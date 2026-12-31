'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect, useCallback } from 'react'
import {
  Search, Filter, MoreHorizontal, UserX, UserCheck,
  Ban, ShieldOff, Mail, Eye, ChevronLeft, ChevronRight, RefreshCw
} from 'lucide-react'

interface User {
  id: string
  name: string | null
  email: string | null
  image: string | null
  status: string
  premiumTier: string | null
  createdAt: string
  _count: { posts: number; connections: number }
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-emerald-500/15 text-emerald-400',
  SUSPENDED: 'bg-amber-500/15 text-amber-400',
  BANNED: 'bg-red-500/15 text-red-400',
}

const TIER_COLORS: Record<string, string> = {
  FREE: 'text-slate-400',
  PREMIUM: 'text-yellow-400',
  BUSINESS: 'text-purple-400',
  RECRUITER_LITE: 'text-orange-400',
  SALES_NAVIGATOR: 'text-teal-400',
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [offset, setOffset] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null)
  const [bulkLoading, setBulkLoading] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const limit = 20

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset) })
      if (status !== 'all') p.set('status', status)
      if (search) p.set('search', search)
      const r = await fetch('/api/admin/users?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setUsers(d.users ?? [])
        setTotal(d.total ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, status, search])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const moderateUser = async (userId: string, action: string) => {
    try {
      const r = await fetch('/api/admin/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUserId: userId, action, reason: 'Admin action' }),
      })
      if (r.ok) {
        showToast(action.replace(/_/g, ' ') + ' applied')
      } else {
        showToast('Action failed', 'err')
      }
      fetchUsers()
    } finally {
      setMenuOpenId(null)
    }
  }

  const bulkAction = async (action: string) => {
    if (!selected.size) return
    setBulkLoading(true)
    try {
      const r = await fetch('/api/admin/bulk-operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, userIds: Array.from(selected) }),
      })
      if (r.ok) {
        showToast('Bulk ' + action + ' applied to ' + selected.size + ' users')
      } else {
        showToast('Bulk action failed', 'err')
      }
      setSelected(new Set())
      fetchUsers()
    } finally {
      setBulkLoading(false)
    }
  }

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const n = new Set(prev)
      if (n.has(id)) { n.delete(id) } else { n.add(id) }
      return n
    })
  }

  const totalPages = Math.ceil(total / limit)
  const currentPage = Math.floor(offset / limit) + 1

  return (
    <div className="space-y-5">
      {toast && (
        <div className={'fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-xl text-white ' + (toast.type === 'ok' ? 'bg-emerald-600' : 'bg-red-600')}>
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">User Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} total users</p>
        </div>
        <button onClick={fetchUsers} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] transition-colors">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-60 bg-[#0a0f1a] border border-white/[0.07] rounded-lg px-3 py-2">
          <Search className="h-4 w-4 text-slate-500 shrink-0" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0) }}
            placeholder="Search name or email"
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
        </div>
        <div className="flex items-center gap-2 bg-[#0a0f1a] border border-white/[0.07] rounded-lg px-3 py-2">
          <Filter className="h-4 w-4 text-slate-500" />
          <select
            value={status}
            onChange={e => { setStatus(e.target.value); setOffset(0) }}
            className="bg-transparent text-sm text-white outline-none"
          >
            <option value="all">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="BANNED">Banned</option>
          </select>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-600/10 border border-blue-500/20">
          <span className="text-sm font-medium text-blue-300">{selected.size} selected</span>
          <div className="flex items-center gap-2 ml-auto">
            <button onClick={() => bulkAction('suspend')} disabled={bulkLoading} className="px-3 py-1.5 rounded-lg bg-amber-600/20 text-amber-300 text-xs font-semibold hover:bg-amber-600/30 disabled:opacity-50">Suspend</button>
            <button onClick={() => bulkAction('unsuspend')} disabled={bulkLoading} className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 text-xs font-semibold hover:bg-emerald-600/30 disabled:opacity-50">Unsuspend</button>
            <button onClick={() => bulkAction('ban')} disabled={bulkLoading} className="px-3 py-1.5 rounded-lg bg-red-600/20 text-red-300 text-xs font-semibold hover:bg-red-600/30 disabled:opacity-50">Ban</button>
            <button onClick={() => setSelected(new Set())} className="px-3 py-1.5 rounded-lg bg-white/5 text-slate-300 text-xs font-semibold">Clear</button>
          </div>
        </div>
      )}

      <div className="bg-[#0a0f1a] border border-white/[0.07] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              <th className="px-4 py-3 text-left w-8">
                <input type="checkbox" checked={selected.size === users.length && users.length > 0}
                  onChange={() => selected.size === users.length ? setSelected(new Set()) : setSelected(new Set(users.map(u => u.id)))}
                  className="accent-blue-500" />
              </th>
              {['User', 'Status', 'Tier', 'Posts', 'Connections', 'Joined', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="py-16 text-center text-slate-500">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />Loading
                </div>
              </td></tr>
            ) : users.length === 0 ? (
              <tr><td colSpan={8} className="py-16 text-center text-slate-500">No users found</td></tr>
            ) : users.map(user => (
              <tr key={user.id} className={'border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors ' + (selected.has(user.id) ? 'bg-blue-600/5' : '')}>
                <td className="px-4 py-3">
                  <input type="checkbox" checked={selected.has(user.id)} onChange={() => toggleSelect(user.id)} className="accent-blue-500" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden">
                      {user.image ? <img src={user.image} alt="" className="h-full w-full object-cover" /> : user.name?.[0] ?? '?'}
                    </div>
                    <div>
                      <p className="text-white font-medium text-[13px]">{user.name ?? '(no name)'}</p>
                      <p className="text-slate-500 text-[11px]">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={'px-2 py-0.5 rounded-full text-[11px] font-semibold ' + (STATUS_COLORS[user.status] ?? 'bg-slate-500/15 text-slate-400')}>{user.status}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={'text-[12px] font-semibold ' + (TIER_COLORS[user.premiumTier ?? 'FREE'] ?? 'text-slate-400')}>{user.premiumTier || 'Free'}</span>
                </td>
                <td className="px-4 py-3 text-slate-300 text-[13px] tabular-nums">{user._count?.posts ?? 0}</td>
                <td className="px-4 py-3 text-slate-300 text-[13px] tabular-nums">{user._count?.connections ?? 0}</td>
                <td className="px-4 py-3 text-slate-500 text-[12px]">{new Date(user.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right">
                  <div className="relative inline-block">
                    <button onClick={() => setMenuOpenId(menuOpenId === user.id ? null : user.id)}
                      className="h-7 w-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors">
                      <MoreHorizontal className="h-4 w-4 text-slate-400" />
                    </button>
                    {menuOpenId === user.id && (
                      <div className="absolute right-0 top-8 z-20 w-48 bg-[#111827] border border-white/10 rounded-xl shadow-2xl py-1.5">
                        <button onClick={() => window.open('/profile/' + user.id, '_blank')} className="w-full flex items-center gap-2.5 px-3 py-2 text-[12px] text-slate-300 hover:bg-white/5">
                          <Eye className="h-3.5 w-3.5" />View Profile
                        </button>
                        <button onClick={() => moderateUser(user.id, 'WARN')} className="w-full flex items-center gap-2.5 px-3 py-2 text-[12px] text-yellow-300 hover:bg-white/5">
                          <Mail className="h-3.5 w-3.5" />Warn User
                        </button>
                        {user.status !== 'SUSPENDED' ? (
                          <button onClick={() => moderateUser(user.id, 'SUSPEND_USER')} className="w-full flex items-center gap-2.5 px-3 py-2 text-[12px] text-amber-300 hover:bg-white/5">
                            <UserX className="h-3.5 w-3.5" />Suspend
                          </button>
                        ) : (
                          <button onClick={() => moderateUser(user.id, 'UNSUSPEND_USER')} className="w-full flex items-center gap-2.5 px-3 py-2 text-[12px] text-emerald-300 hover:bg-white/5">
                            <UserCheck className="h-3.5 w-3.5" />Unsuspend
                          </button>
                        )}
                        {user.status !== 'BANNED' ? (
                          <button onClick={() => moderateUser(user.id, 'BAN_USER')} className="w-full flex items-center gap-2.5 px-3 py-2 text-[12px] text-red-400 hover:bg-white/5">
                            <Ban className="h-3.5 w-3.5" />Permanent Ban
                          </button>
                        ) : (
                          <button onClick={() => moderateUser(user.id, 'UNBAN_USER')} className="w-full flex items-center gap-2.5 px-3 py-2 text-[12px] text-emerald-300 hover:bg-white/5">
                            <ShieldOff className="h-3.5 w-3.5" />Unban
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-[12px] text-slate-500">
          Showing {offset + 1}–{Math.min(offset + limit, total)} of {total.toLocaleString()}
        </p>
        <div className="flex items-center gap-2">
          <button onClick={() => setOffset(Math.max(0, offset - limit))} disabled={offset === 0}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] disabled:opacity-40 transition-colors">
            <ChevronLeft className="h-4 w-4 text-slate-400" />
          </button>
          <span className="text-[12px] text-slate-400 px-2">{currentPage} / {totalPages || 1}</span>
          <button onClick={() => setOffset(offset + limit)} disabled={offset + limit >= total}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06] disabled:opacity-40 transition-colors">
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  )
}
