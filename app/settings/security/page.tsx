'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import {
  AlertTriangle,
  CheckCircle2,
  Laptop,
  Shield,
  Smartphone,
  Trash2,
  TriangleAlert,
  LockKeyhole
} from 'lucide-react'

type Severity = 'low' | 'medium' | 'high'

interface RiskAlert {
  id: string
  severity: Severity
  title: string
  description: string
  action: string
}

interface SessionItem {
  id: string
  expiresAt: string
  isCurrent: boolean
  source: string
}

interface TrustedDevice {
  id: string
  endpoint: string
  deviceName: string
  platform: string
  browser: string
  createdAt: string
  lastSeenAt: string
}

interface TrustCenterPayload {
  profile: {
    email: string
    twoFactorEnabled: boolean
    emailVerified: boolean
    phoneVerified: boolean
  }
  activeSessions: SessionItem[]
  trustedDevices: TrustedDevice[]
  riskAlerts: RiskAlert[]
}

export default function SecurityTrustCenterPage() {
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [data, setData] = useState<TrustCenterPayload | null>(null)
  const [challengePassword, setChallengePassword] = useState('')
  const [stepUpVerifiedAt, setStepUpVerifiedAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const isStepUpValid = useMemo(() => {
    if (!stepUpVerifiedAt) return false
    const verifiedMs = new Date(stepUpVerifiedAt).getTime()
    return Date.now() - verifiedMs < 5 * 60 * 1000
  }, [stepUpVerifiedAt])

  const loadTrustCenter = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/security/trust-center')
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to load trust center')
      }

      setData(payload)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load trust center')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTrustCenter()
  }, [])

  const runStepUpChallenge = async () => {
    setError(null)

    if (!challengePassword.trim()) {
      setError('Enter your current password to verify this session.')
      return
    }

    try {
      setUpdating(true)
      const response = await fetch('/api/security/step-up-challenge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: challengePassword })
      })

      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload.error || 'Step-up challenge failed')
      }

      setStepUpVerifiedAt(payload.verifiedAt)
      setChallengePassword('')
    } catch (challengeError) {
      setError(challengeError instanceof Error ? challengeError.message : 'Step-up challenge failed')
    } finally {
      setUpdating(false)
    }
  }

  const applyTrustAction = async (action: string, targetId?: string) => {
    setError(null)

    const privilegedActions = new Set(['revoke-all-sessions', 'remove-all-devices'])
    if (privilegedActions.has(action) && !isStepUpValid) {
      setError('Run step-up verification first for high-impact security actions.')
      return
    }

    try {
      setUpdating(true)
      const response = await fetch('/api/security/trust-center', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, targetId })
      })

      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload.error || 'Action failed')
      }

      await loadTrustCenter()
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Action failed')
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
        <Header />
        <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <p className="text-sm text-gray-600">Loading trust center...</p>
          </div>
        </div>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col justify-between">
      <Header />
      <div className="flex-1 max-w-[1128px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 w-full">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
                <Shield className="w-6 h-6 text-blue-700" />
                Security Trust Center
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Manage active sessions, trusted devices, and risk signals for your account.
              </p>
            </div>
            <Link
              href="/settings/security/2fa"
              className="px-4 py-2 bg-blue-700 text-white rounded-full text-sm font-semibold hover:bg-blue-800"
            >
              Manage 2FA
            </Link>
          </div>
        </div>

        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Risk Alerts</h2>
              {!data || data.riskAlerts.length === 0 ? (
                <p className="text-sm text-green-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  No active security risks detected.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.riskAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`rounded-lg border p-4 ${
                        alert.severity === 'high'
                          ? 'bg-red-50 border-red-200'
                          : alert.severity === 'medium'
                            ? 'bg-yellow-50 border-yellow-200'
                            : 'bg-blue-50 border-blue-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{alert.title}</p>
                          <p className="text-sm text-gray-700 mt-1">{alert.description}</p>
                        </div>
                        <TriangleAlert className="w-4 h-4 text-gray-700 mt-0.5" />
                      </div>
                      <Link
                        href={alert.action}
                        className="inline-block mt-3 text-sm text-blue-700 font-semibold hover:underline"
                      >
                        Review recommendation
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Active Sessions</h2>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => applyTrustAction('revoke-all-sessions')}
                  className="px-3 py-1.5 text-sm border border-red-200 text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-60"
                >
                  Revoke All Sessions
                </button>
              </div>

              <div className="space-y-3">
                {data?.activeSessions.map((item) => (
                  <div key={item.id} className="border border-gray-200 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Laptop className="w-4 h-4 text-gray-600" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {item.source.toUpperCase()} session {item.isCurrent ? '(current)' : ''}
                        </p>
                        <p className="text-xs text-gray-600">
                          Expires {new Date(item.expiresAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {!item.isCurrent ? (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => applyTrustAction('revoke-session', item.id)}
                        className="text-xs px-2 py-1 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-60"
                      >
                        Revoke
                      </button>
                    ) : null}
                  </div>
                ))}

                {data?.activeSessions.length === 0 ? (
                  <p className="text-sm text-gray-600">No active persisted sessions found.</p>
                ) : null}
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Trusted Devices</h2>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => applyTrustAction('remove-all-devices')}
                  className="px-3 py-1.5 text-sm border border-red-200 text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-60"
                >
                  Remove All Devices
                </button>
              </div>

              <div className="space-y-3">
                {data?.trustedDevices.map((device) => (
                  <div key={device.id} className="border border-gray-200 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Smartphone className="w-4 h-4 text-gray-600" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{device.deviceName}</p>
                        <p className="text-xs text-gray-600">{device.platform} • {device.browser}</p>
                        <p className="text-xs text-gray-500">Last seen {new Date(device.lastSeenAt).toLocaleString()}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => applyTrustAction('remove-device', device.id)}
                      className="text-xs px-2 py-1 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-60 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  </div>
                ))}

                {data?.trustedDevices.length === 0 ? (
                  <p className="text-sm text-gray-600">No trusted devices registered yet.</p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Step-up Challenge</h2>
              <p className="text-sm text-gray-600 mb-3">
                Verify your current password before high-impact actions like revoking all sessions or devices.
              </p>

              <input
                type="password"
                value={challengePassword}
                onChange={(event) => setChallengePassword(event.target.value)}
                placeholder="Enter current password"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-3"
              />

              <button
                type="button"
                disabled={updating}
                onClick={runStepUpChallenge}
                className="w-full px-4 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                <LockKeyhole className="w-4 h-4" />
                Verify Session
              </button>

              <p className={`text-xs mt-3 ${isStepUpValid ? 'text-green-700' : 'text-gray-600'}`}>
                {isStepUpValid
                  ? 'Step-up verified for this session (5 minutes).'
                  : 'Step-up verification not active.'}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Security Status</h2>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Email verified</span>
                  <span className={data?.profile.emailVerified ? 'text-green-700' : 'text-yellow-700'}>
                    {data?.profile.emailVerified ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">Phone verified</span>
                  <span className={data?.profile.phoneVerified ? 'text-green-700' : 'text-yellow-700'}>
                    {data?.profile.phoneVerified ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-700">2FA enabled</span>
                  <span className={data?.profile.twoFactorEnabled ? 'text-green-700' : 'text-red-700'}>
                    {data?.profile.twoFactorEnabled ? 'Yes' : 'No'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
