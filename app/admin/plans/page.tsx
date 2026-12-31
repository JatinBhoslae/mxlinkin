'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect, useCallback } from 'react'
import { Plus, RefreshCw, Pencil, Trash2, X, Star, Package } from 'lucide-react'

interface Plan {
  id: string
  tierKey: string
  name: string
  price: number
  interval: string
  description: string
  features: string[]
  popular: boolean
  sortOrder: number
  active: boolean
}

const emptyDraft = {
  tierKey: '',
  name: '',
  price: 29.99,
  interval: 'month',
  description: '',
  features: '',
  popular: false,
  sortOrder: 0,
  active: true,
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState(emptyDraft)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const fetchPlans = useCallback(async () => {
    setLoading(true)
    try {
      const r = await fetch('/api/admin/plans')
      if (r.ok) {
        const d = await r.json()
        setPlans(d.plans ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchPlans() }, [fetchPlans])

  const openCreate = () => {
    setEditingId(null)
    setDraft(emptyDraft)
    setError(null)
    setEditorOpen(true)
  }

  const openEdit = (p: Plan) => {
    setEditingId(p.id)
    setDraft({
      tierKey: p.tierKey,
      name: p.name,
      price: p.price,
      interval: p.interval,
      description: p.description,
      features: p.features.join('\n'),
      popular: p.popular,
      sortOrder: p.sortOrder,
      active: p.active,
    })
    setError(null)
    setEditorOpen(true)
  }
  const save = async () => {
    setSaving(true)
    setError(null)
    try {
      const payload = {
        tierKey: draft.tierKey,
        name: draft.name,
        price: Number(draft.price),
        interval: draft.interval,
        description: draft.description,
        features: draft.features.split('\n').map(f => f.trim()).filter(Boolean),
        popular: draft.popular,
        sortOrder: Number(draft.sortOrder),
        active: draft.active,
      }
      const r = await fetch(editingId ? `/api/admin/plans/${editingId}` : '/api/admin/plans', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!r.ok) {
        const d = await r.json().catch(() => ({}))
        setError(d.error || 'Failed to save plan')
        return
      }
      setEditorOpen(false)
      await fetchPlans()
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: string) => {
    if (!confirm('Delete this plan? Existing subscribers keep their current tier.')) return
    const r = await fetch(`/api/admin/plans/${id}`, { method: 'DELETE' })
    if (r.ok) await fetchPlans()
  }

  const toggleActive = async (p: Plan) => {
    const r = await fetch(`/api/admin/plans/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !p.active }),
    })
    if (r.ok) await fetchPlans()
  }

  const filtered = plans.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.tierKey.toLowerCase().includes(search.toLowerCase())
  )
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Pricing Plans</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {plans.length} plans · controls the /premium pricing table
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search plans..."
            className="h-9 rounded-lg bg-white/5 border border-white/[0.06] px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button onClick={fetchPlans} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
            <RefreshCw className={'h-4 w-4 text-slate-400 ' + (loading ? 'animate-spin' : '')} />
          </button>
          <button onClick={openCreate} className="h-9 rounded-lg bg-indigo-500 hover:bg-indigo-400 px-3 text-sm font-medium text-white flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> New Plan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filtered.map(p => (
          <div key={p.id} className={'rounded-xl border p-4 ' + (p.active ? 'bg-slate-900/60 border-white/[0.08]' : 'bg-slate-900/30 border-white/[0.04] opacity-70')}>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-semibold text-white">{p.name}</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{p.tierKey}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {p.popular && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">POPULAR</span>}
                <span className={'text-[10px] px-1.5 py-0.5 rounded ' + (p.active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-500/15 text-slate-400')}>
                  {p.active ? 'ACTIVE' : 'HIDDEN'}
                </span>
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-white">
              ${p.price.toFixed(2)}
              <span className="text-xs font-normal text-slate-500">/{p.interval}</span>
            </p>
            <p className="mt-1 text-xs text-slate-500 line-clamp-2">{p.description}</p>
            <ul className="mt-3 space-y-1">
              {p.features.slice(0, 3).map((f, i) => (
                <li key={i} className="text-xs text-slate-400 flex gap-1.5">
                  <span className="text-emerald-400">&#10003;</span>{f}
                </li>
              ))}
              {p.features.length > 3 && (
                <li className="text-[11px] text-slate-500">+{p.features.length - 3} more</li>
              )}
            </ul>
            <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between">
              <button onClick={() => toggleActive(p)} className="text-[11px] text-slate-400 hover:text-white">
                {p.active ? 'Hide from pricing' : 'Show in pricing'}
              </button>
              <div className="flex items-center gap-1">
                <button onClick={() => openEdit(p)} className="h-7 w-7 rounded-md bg-white/5 hover:bg-white/10 flex items-center justify-center">
                  <Pencil className="h-3.5 w-3.5 text-slate-400" />
                </button>
                <button onClick={() => remove(p.id)} className="h-7 w-7 rounded-md bg-white/5 hover:bg-red-500/20 flex items-center justify-center">
                  <Trash2 className="h-3.5 w-3.5 text-red-400" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {!loading && filtered.length === 0 && (
        <div className="text-center py-16 text-slate-500 text-sm">No plans found.</div>
      )}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={() => setEditorOpen(false)}>
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">{editingId ? 'Edit Plan' : 'New Plan'}</h2>
              <button onClick={() => setEditorOpen(false)} className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-slate-400">Tier Key (e.g. PREMIUM)</span>
                <input value={draft.tierKey} onChange={e => setDraft({ ...draft, tierKey: e.target.value.toUpperCase() })} placeholder="PREMIUM"
                  className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white font-mono focus:outline-none" />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Display Name</span>
                <input value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="Premium"
                  className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none" />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Price (USD)</span>
                <input type="number" step="0.01" min="0" value={draft.price} onChange={e => setDraft({ ...draft, price: parseFloat(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none" />
              </label>
              <label className="block">
                <span className="text-xs text-slate-400">Interval</span>
                <select value={draft.interval} onChange={e => setDraft({ ...draft, interval: e.target.value })}
                  className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none">
                  <option value="month">month</option>
                  <option value="year">year</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="text-xs text-slate-400">Description</span>
              <input value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })}
                className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white focus:outline-none" />
            </label>

            <label className="block">
              <span className="text-xs text-slate-400">Features (one per line)</span>
              <textarea value={draft.features} onChange={e => setDraft({ ...draft, features: e.target.value })} rows={6} placeholder={'Unlimited searches\nSee who viewed you'}
                className="mt-1 w-full rounded-lg bg-white/5 border border-white/[0.08] px-3 py-2 text-sm text-white font-mono focus:outline-none" />
            </label>

            <div className="flex items-center gap-5">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={draft.popular} onChange={e => setDraft({ ...draft, popular: e.target.checked })} className="accent-amber-500" />
                <Star className="h-3.5 w-3.5 text-amber-400" /> Mark popular
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={draft.active} onChange={e => setDraft({ ...draft, active: e.target.checked })} className="accent-emerald-500" />
                Visible in pricing table
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300 ml-auto">
                Sort
                <input type="number" value={draft.sortOrder} onChange={e => setDraft({ ...draft, sortOrder: parseInt(e.target.value) || 0 })}
                  className="w-16 rounded-lg bg-white/5 border border-white/[0.08] px-2 py-1 text-sm text-white focus:outline-none" />
              </label>
            </div>

            {error && <p className="text-sm text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditorOpen(false)} className="h-9 px-4 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-slate-300">Cancel</button>
              <button onClick={save} disabled={saving} className="h-9 px-4 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-sm font-medium text-white disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
