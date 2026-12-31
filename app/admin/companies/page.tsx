'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { Search, ChevronLeft, ChevronRight, RefreshCw, BadgeCheck, ExternalLink } from 'lucide-react'

interface Company {
  id: string
  name: string
  industry: string | null
  size: string | null
  verified: boolean
  createdAt: string
  _count: { employees: number; jobs: number } | null
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const limit = 25

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchCompanies = useCallback(async () => {
    setLoading(true)
    try {
      const p = new URLSearchParams({ limit: String(limit), offset: String(offset) })
      if (search) p.set('search', search)
      const r = await fetch('/api/companies?' + p.toString())
      if (r.ok) {
        const d = await r.json()
        setCompanies(d.companies ?? [])
        setTotal(d.total ?? d.count ?? 0)
      }
    } finally {
      setLoading(false)
    }
  }, [offset, search])

  useEffect(() => { fetchCompanies() }, [fetchCompanies])

  const toggleVerify = async (company: Company) => {
    try {
      const r = await fetch('/api/companies/' + company.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verified: !company.verified }),
      })
      if (r.ok) { showToast(company.verified ? 'Verification removed' : 'Company verified') }
      else { showToast('Update failed', 'err') }
      fetchCompanies()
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
          <h1 className="text-xl font-bold text-white">Companies</h1>
          <p className="text-sm text-slate-500 mt-0.5">{total.toLocaleString()} companies</p>
        </div>
        <button onClick={fetchCompanies} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      <div className="flex items-center gap-2 flex-1 bg-[#0a0f1a] border border-white/[0.07] rounded-lg px-3 py-2 max-w-sm">
        <Search className="h-4 w-4 text-slate-500 shrink-0" />
        <input value={search} onChange={e => { setSearch(e.target.value); setOffset(0) }}
          placeholder="Search companies" className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none" />
      </div>

      <div className="bg-[#0a0f1a] border border-white/[0.07] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {['Company', 'Industry', 'Size', 'Employees', 'Jobs', 'Verified', 'Created', 'Actions'].map(h => (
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
            ) : companies.length === 0 ? (
              <tr><td colSpan={8} className="py-16 text-center text-slate-500">No companies found</td></tr>
            ) : companies.map(co => (
              <tr key={co.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                <td className="px-4 py-3 text-white text-[13px] font-medium">{co.name}</td>
                <td className="px-4 py-3 text-slate-400 text-[12px]">{co.industry ?? '—'}</td>
                <td className="px-4 py-3 text-slate-400 text-[12px]">{co.size ?? '—'}</td>
                <td className="px-4 py-3 text-slate-300 text-[13px] tabular-nums">{co._count?.employees ?? 0}</td>
                <td className="px-4 py-3 text-slate-300 text-[13px] tabular-nums">{co._count?.jobs ?? 0}</td>
                <td className="px-4 py-3">
                  {co.verified ? (
                    <span className="flex items-center gap-1.5 text-[12px] text-emerald-400 font-semibold">
                      <BadgeCheck className="h-4 w-4" />Verified
                    </span>
                  ) : <span className="text-[12px] text-slate-500">—</span>}
                </td>
                <td className="px-4 py-3 text-slate-500 text-[12px]">{new Date(co.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggleVerify(co)}
                      className={'px-2 py-1 rounded text-[11px] font-semibold ' +
                        (co.verified ? 'bg-red-600/20 text-red-400 hover:bg-red-600/30' : 'bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30')}>
                      {co.verified ? 'Unverify' : 'Verify'}
                    </button>
                    <a href={'/company/' + co.id} target="_blank" rel="noreferrer"
                      className="h-6 w-6 rounded flex items-center justify-center bg-white/5 hover:bg-white/10">
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  </div>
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
