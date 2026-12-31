'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import { Save, X, Settings, RefreshCw, Crown } from 'lucide-react'

interface FlagState {
  enabled: boolean
  premiumOnly?: boolean
  description?: string
  // allow extra keys (provider, stunServers, etc.)
  [key: string]: unknown
}

type FlagsMap = Record<string, FlagState>

const FLAG_LABELS: Record<string, string> = {
  redis: 'Redis Caching',
  email: 'Email Notifications',
  liveStreaming: 'Live Streaming',
  contactsImport: 'Contacts Import',
  webrtcTurn: 'WebRTC TURN Relay',
  videoProcessing: 'Video Processing',
  calls: 'Audio & Video Calls',
}

export default function SettingsPage() {
  const [flags, setFlags] = useState<FlagsMap>({})
  const [original, setOriginal] = useState<FlagsMap>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchFlags = async () => {
    setLoading(true)
    try {
      const r = await fetch('/api/admin/feature-flags')
      if (r.ok) {
        const d = await r.json()
        // getFeatureFlags() returns a flat object keyed by flag name
        const map: FlagsMap = {}
        for (const [key, val] of Object.entries(d)) {
          if (val && typeof val === 'object' && 'enabled' in (val as object)) {
            map[key] = val as FlagState
          }
        }
        setFlags(map)
        setOriginal(JSON.parse(JSON.stringify(map)))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchFlags() }, [])

  const toggleEnabled = (key: string) => {
    setFlags(prev => ({ ...prev, [key]: { ...prev[key], enabled: !prev[key].enabled } }))
  }

  const togglePremiumOnly = (key: string) => {
    setFlags(prev => ({ ...prev, [key]: { ...prev[key], premiumOnly: !prev[key].premiumOnly } }))
  }

  const hasChanges = JSON.stringify(flags) !== JSON.stringify(original)

  const save = async () => {
    setSaving(true)
    try {
      const r = await fetch('/api/admin/feature-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(flags),
      })
      if (!r.ok) throw new Error('Save failed')
      showToast('Settings saved')
      setOriginal(JSON.parse(JSON.stringify(flags)))
    } catch {
      showToast('Save failed', 'err')
    } finally {
      setSaving(false)
    }
  }

  const discard = () => {
    setFlags(JSON.parse(JSON.stringify(original)))
  }

  const flagKeys = Object.keys(flags).filter(k => k !== 'description')

  return (
    <div className="space-y-5">
      {toast && (
        <div className={'fixed top-4 right-4 z-50 px-4 py-2.5 rounded-lg text-sm font-medium shadow-xl text-white ' + (toast.type === 'ok' ? 'bg-emerald-600' : 'bg-red-600')}>
          {toast.msg}
        </div>
      )}
      {hasChanges && (
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3 rounded-xl bg-blue-600/15 border border-blue-500/30">
          <span className="text-sm text-blue-300 font-medium">You have unsaved changes</span>
          <div className="flex gap-3">
            <button onClick={discard} className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-semibold flex items-center gap-2">
              <X className="h-4 w-4" />Discard
            </button>
            <button onClick={save} disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60">
              <Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Platform Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">Feature flags and platform configuration</p>
        </div>
        <button onClick={fetchFlags} className="h-9 w-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/[0.06]">
          <RefreshCw className="h-4 w-4 text-slate-400" />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex items-center gap-2 text-slate-500">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />Loading
          </div>
        </div>
      ) : flagKeys.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <Settings className="h-10 w-10 mb-3 opacity-40" />
          <p>No feature flags configured</p>
        </div>
      ) : (
        <div className="bg-[#0a0f1a] border border-white/[0.07] rounded-xl divide-y divide-white/[0.06]">
          {flagKeys.map(key => {
            const flag = flags[key]
            const label = FLAG_LABELS[key] ?? key
            const desc = typeof flag.description === 'string' ? flag.description : undefined
            const hasPremiumToggle = 'premiumOnly' in flag

            return (
              <div key={key} className="px-5 py-4 hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0 mr-8">
                    <p className="text-white font-medium text-[14px]">{label}</p>
                    {desc && <p className="text-slate-500 text-[12px] mt-0.5">{desc}</p>}
                  </div>
                  {/* Enable/Disable toggle */}
                  <button
                    onClick={() => toggleEnabled(key)}
                    className={'relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ' +
                      (flag.enabled ? 'bg-blue-600' : 'bg-white/10')}
                    title={flag.enabled ? 'Disable' : 'Enable'}
                  >
                    <span className={'inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ' +
                      (flag.enabled ? 'translate-x-5' : 'translate-x-0')} />
                  </button>
                </div>

                {/* Premium-only sub-toggle (only for flags that support it, e.g. calls) */}
                {hasPremiumToggle && flag.enabled && (
                  <div className="flex items-center justify-between mt-3 pl-1">
                    <div className="flex items-center gap-2 text-[13px] text-amber-400">
                      <Crown className="w-3.5 h-3.5" />
                      <span>Premium members only</span>
                    </div>
                    <button
                      onClick={() => togglePremiumOnly(key)}
                      className={'relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors ' +
                        (flag.premiumOnly ? 'bg-amber-500' : 'bg-white/10')}
                      title={flag.premiumOnly ? 'Make available to everyone' : 'Restrict to premium'}
                    >
                      <span className={'inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform ' +
                        (flag.premiumOnly ? 'translate-x-4' : 'translate-x-0')} />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

