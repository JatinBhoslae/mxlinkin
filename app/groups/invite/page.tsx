'use client'

export const dynamic = 'force-dynamic'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Link2, Copy, Check, RefreshCw, Trash2, ArrowLeft, AlertCircle, Users } from 'lucide-react'

function GroupInviteManageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const groupId = searchParams?.get('groupId') ?? null

  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<'generate' | 'revoke' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [invite, setInvite] = useState<{ inviteCode: string | null; inviteLink: string | null } | null>(null)

  const loadInvite = useCallback(async () => {
    if (!groupId) {
      setError('No group selected. Open this page from a group you own.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/groups/${groupId}/invite`)
      const data = await res.json().catch(() => ({}))

      if (!res.ok) throw new Error(data.error || 'Failed to load invite link')

      setInvite(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load invite link')
    } finally {
      setLoading(false)
    }
  }, [groupId])

  useEffect(() => {
    void loadInvite()
  }, [loadInvite])

  const handleGenerate = async () => {
    if (!groupId) return
    setActionLoading('generate')
    setError(null)

    try {
      const res = await fetch(`/api/groups/${groupId}/invite`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to generate invite link')
      setInvite(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate invite link')
    } finally {
      setActionLoading(null)
    }
  }

  const handleRevoke = async () => {
    if (!groupId) return
    setActionLoading('revoke')
    setError(null)

    try {
      const res = await fetch(`/api/groups/${groupId}/invite`, { method: 'DELETE' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed to revoke invite link')
      await loadInvite()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke invite link')
    } finally {
      setActionLoading(null)
    }
  }

  const handleCopy = async () => {
    if (!invite?.inviteLink) return
    try {
      await navigator.clipboard.writeText(invite.inviteLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy to clipboard')
    }
  }

  return (
    <main className="mx-auto w-full max-w-[600px] px-4 py-8 sm:px-6">
      <button
        onClick={() => router.back()}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to group
      </button>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-6 py-4">
          <h1 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
            <Users className="h-5 w-5 text-[#0a66c2]" />
            Invite people to your group
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Share a link that lets people join this group instantly.
          </p>
        </div>

        {error && (
          <div className="mx-6 mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="px-6 py-5">
          {loading ? (
            <div className="py-8 text-center">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-4 border-gray-300 border-t-[#0a66c2]" />
              <p className="mt-2 text-sm text-gray-600">Loading invite link...</p>
            </div>
          ) : invite?.inviteCode ? (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Invite link</label>
                <div className="mt-1 flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5">
                    <Link2 className="h-4 w-4 flex-shrink-0 text-gray-400" />
                    <span className="truncate text-sm text-gray-800">{invite.inviteLink}</span>
                  </div>
                  <button
                    onClick={handleCopy}
                    className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-[#0a66c2] px-4 py-2 text-sm font-semibold text-[#0a66c2] hover:bg-[#eef3f8]"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Anyone with this link can request to join the group.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                <button
                  onClick={handleGenerate}
                  disabled={actionLoading !== null}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0a66c2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${actionLoading === 'generate' ? 'animate-spin' : ''}`} />
                  Regenerate link
                </button>
                <button
                  onClick={handleRevoke}
                  disabled={actionLoading !== null}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Revoke link
                </button>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center">
              <p className="text-sm text-gray-600">You don&apos;t have an active invite link yet.</p>
              <button
                onClick={handleGenerate}
                disabled={actionLoading !== null}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#0a66c2] px-5 py-2 text-sm font-semibold text-white hover:bg-[#004182] disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${actionLoading === 'generate' ? 'animate-spin' : ''}`} />
                Generate invite link
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export default function GroupInviteManagePage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-[600px] px-4 py-8 sm:px-6">Loading invite manager...</main>}>
      <GroupInviteManageContent />
    </Suspense>
  )
}
