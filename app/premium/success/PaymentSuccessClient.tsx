'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Clock, XCircle, Loader2, Sparkles, ArrowRight } from 'lucide-react'

type StatusState = 'LOADING' | 'COMPLETED' | 'PENDING' | 'CANCELED'

const TIER_LABELS: Record<string, string> = {
  PREMIUM: 'Premium',
  BUSINESS: 'Business',
  SALES_NAVIGATOR: 'Sales Navigator',
  RECRUITER_LITE: 'Recruiter Lite',
}

export default function PaymentSuccessClient() {
  const [state, setState] = useState<StatusState>('LOADING')
  const [planName, setPlanName] = useState<string | null>(null)
  const [amount, setAmount] = useState<number | null>(null)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [tier, setTier] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('session_id')
    const planParam = params.get('plan')
    if (planParam) setPlanName(TIER_LABELS[planParam] || planParam)

    let cancelled = false
    let pollTimer: ReturnType<typeof setTimeout> | null = null

    const check = async (attempt = 0) => {
      try {
        const url = sessionId
          ? `/api/payments/membership-status?session_id=${encodeURIComponent(sessionId)}`
          : '/api/payments/membership-status'
        const res = await fetch(url, { cache: 'no-store' })
        const data = await res.json()
        if (cancelled) return

        if (!res.ok) throw new Error(data?.error || 'Failed to verify payment')

        if (data.planName) setPlanName(data.planName)
        if (data.amountPaid) setAmount(data.amountPaid)
        if (data.expiresAt) setExpiresAt(data.expiresAt)
        if (data.tier) setTier(data.tier)

        if (data.status === 'COMPLETED' && data.premium) {
          setState('COMPLETED')
          return
        }
        if (data.status === 'CANCELED') {
          setState('CANCELED')
          return
        }

        // PENDING: keep polling while the webhook lands (max ~90s)
        if (attempt < 30) {
          pollTimer = setTimeout(() => check(attempt + 1), 3000)
        } else {
          setState('PENDING')
        }
      } catch (err) {
        if (cancelled) return
        console.error(err)
        if (attempt < 10) {
          pollTimer = setTimeout(() => check(attempt + 1), 3000)
        } else {
          setError(err instanceof Error ? err.message : 'Verification failed')
          setState('PENDING')
        }
      }
    }

    check()
    return () => {
      cancelled = true
      if (pollTimer) clearTimeout(pollTimer)
    }
  }, [])

  const refresh = useCallback(() => {
    setState('LOADING')
    window.location.reload()
  }, [])

  const formatDate = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
      : null

  if (state === 'LOADING') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-gray-600">
          <Loader2 className="h-10 w-10 animate-spin text-[#0a66c2]" />
          <p className="text-sm font-medium">Verifying your payment…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* Header */}
        <div className={`px-6 py-10 text-center ${state === 'COMPLETED' ? 'bg-gradient-to-b from-[#eef6ff] to-white' : 'bg-gradient-to-b from-[#fff8ec] to-white'}`}>
          {state === 'COMPLETED' && (
            <>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#0a66c2]">
                <CheckCircle2 className="h-9 w-9 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Payment successful — welcome to {planName || 'Premium'}!
              </h1>
              <p className="mt-2 text-gray-600">
                Your membership is active. Premium features are unlocked on your account.
              </p>
            </>
          )}
          {state === 'PENDING' && (
            <>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
                <Clock className="h-9 w-9 text-amber-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Almost there — confirming your payment
              </h1>
              <p className="mt-2 text-gray-600">
                Your payment was received, but membership confirmation can take a few
                moments. This page updates automatically.
              </p>
              {error && (
                <p className="mx-auto mt-3 max-w-md rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}
            </>
          )}
          {state === 'CANCELED' && (
            <>
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <XCircle className="h-9 w-9 text-red-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Checkout didn&apos;t complete
              </h1>
              <p className="mt-2 text-gray-600">
                No payment was taken. You can try again at any time.
              </p>
            </>
          )}
        </div>

        {/* Details */}
        <div className="border-t border-gray-100 px-6 py-6">
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-500">Plan</span>
              <span className="font-semibold text-gray-900">{planName || 'Premium'}</span>
            </div>
            {amount !== null && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Amount paid</span>
                <span className="font-semibold text-gray-900">${amount.toFixed(2)}</span>
              </div>
            )}
            {expiresAt && state === 'COMPLETED' && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Renews / expires</span>
                <span className="font-semibold text-gray-900">{formatDate(expiresAt)}</span>
              </div>
            )}
            {tier && state === 'COMPLETED' && (
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Membership</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0a66c2]/10 px-2.5 py-0.5 font-semibold text-[#0a66c2]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {TIER_LABELS[tier] || tier}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50 px-6 py-6 sm:flex-row sm:justify-center">
          {state === 'PENDING' && (
            <button
              onClick={refresh}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0a66c2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004182]"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Re-check status
            </button>
          )}
          <Link
            href="/premium"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0a66c2] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004182]"
          >
            Go to Premium dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/feed"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-6 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            Back to feed
          </Link>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-gray-500">
        A receipt has been sent to your email by Stripe. Manage your subscription any
        time from <Link href="/settings/billing" className="text-[#0a66c2] hover:underline">Billing settings</Link>.
      </p>
    </div>
  )
}
