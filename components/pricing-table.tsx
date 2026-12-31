'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Loader2, Sparkles, ShieldCheck, AlertCircle, Settings2 } from 'lucide-react'

type BillingInterval = 'month' | 'year'

interface Plan {
  tier: string
  name: string
  description: string
  monthly: number
  yearly?: number | null // yearly total; null/undefined = yearly not supported
  features: string[]
  popular: boolean
}

const DEFAULT_PLANS: Plan[] = [
  {
    tier: 'PREMIUM',
    name: 'Premium',
    description: 'Everything you need to advance your career',
    monthly: 29.99,
    yearly: 299.99,
    features: [
      'Unlimited people browsing & searches',
      'See who viewed your profile',
      'Premium analytics and insights',
      '5 InMail messages per month',
      'Online video courses',
      'Salary insights',
    ],
    popular: false,
  },
  {
    tier: 'BUSINESS',
    name: 'Business',
    description: 'Grow your business presence and reach',
    monthly: 59.99,
    yearly: 599.99,
    features: [
      'Everything in Premium',
      'Unlimited InMail messages',
      'Business analytics and insights',
      'Applicant tracking tools',
      'Company page analytics',
      'Learning platform access',
    ],
    popular: true,
  },
  {
    tier: 'SALES_NAVIGATOR',
    name: 'Sales Navigator',
    description: 'Generate leads and build pipeline faster',
    monthly: 99.99,
    yearly: 999.99,
    features: [
      'Extended network access',
      'Advanced search filters',
      'Real-time sales insights',
      'CRM sync',
      'Lead recommendations',
      'Notes and tags on profiles',
    ],
    popular: false,
  },
  {
    tier: 'RECRUITER_LITE',
    name: 'Recruiter Lite',
    description: 'Find and hire top talent efficiently',
    monthly: 119.99,
    yearly: 1199.99,
    features: [
      'Everything in Business',
      'Recruiter search filters',
      'Applicant tracking',
      'Interview scheduling',
      'Talent pools',
      'Priority support',
    ],
    popular: false,
  },
]

const PRICE_BY_TIER: Record<string, { price: number }> = {
  PREMIUM: { price: 29.99 },
  BUSINESS: { price: 59.99 },
  SALES_NAVIGATOR: { price: 99.99 },
  RECRUITER_LITE: { price: 119.99 },
}

interface PricingTableProps {
  currentTier?: string
  onSelectPlan?: (tier: string) => void
}

export default function PricingTable({
  currentTier = 'FREE',
  onSelectPlan,
}: PricingTableProps) {
  const [interval, setInterval] = useState<BillingInterval>('month')
  const [plans, setPlans] = useState<Plan[] | null>(null)
  const [plansError, setPlansError] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [loading, setLoading] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [managing, setManaging] = useState(false)

  // Load curated plans from the DB (prices come from here, not the client).
  useEffect(() => {
    fetch('/api/plans')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.plans) && d.plans.length > 0) {
          setPlans(
            d.plans.map(
              (p: {
                name: string
                tierKey: string
                price: number
                interval: string
                description: string
                features: string[]
                popular: boolean
              }) => ({
                tier: p.tierKey,
                name: p.name,
                description: p.description,
                monthly: Number(p.price),
                yearly: Number(p.price) * 10, // 2 months free on yearly billing
                features: Array.isArray(p.features) ? p.features : [],
                popular: p.popular,
              })
            )
          )
        } else {
          setPlansError(true)
        }
      })
      .catch(() => setPlansError(true))
  }, [])

  const displayPlans = useMemo(() => plans ?? DEFAULT_PLANS, [plans])

  const startCheckout = async (tier: string) => {
    setSelectedPlan(tier)
    setCheckoutError(null)

    if (onSelectPlan) {
      onSelectPlan(tier)
      return
    }

    setLoading(tier)
    try {
      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: tier }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to create checkout session')
      }
      if (data.url) {
        // Full redirect to Stripe Hosted Checkout.
        window.location.href = data.url
        return
      }
      throw new Error('Checkout session did not return a redirect URL')
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to start checkout. Please try again.'
      setCheckoutError(message)
      setLoading(null)
    }
  }

  const openBillingPortal = async () => {
    setManaging(true)
    setCheckoutError(null)
    try {
      const res = await fetch('/api/payments/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || 'Could not open the billing portal')
      }
      window.location.href = data.url
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : 'Could not open the billing portal. Please try again.'
      )
      setManaging(false)
    }
  }

  const isFreeTier = currentTier === 'FREE'

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0a66c2]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#0a66c2]">
          <Sparkles className="h-3.5 w-3.5" />
          MXLinkin Premium
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl lg:text-5xl">
          Get the tools to move your career forward
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-gray-600 sm:text-lg">
          {isFreeTier
            ? 'Unlock who viewed your profile, InMail messaging, analytics and more with a Premium plan.'
            : 'You are on a Premium plan. Explore other tiers to upgrade your membership.'}
        </p>
      </div>

      {/* Billing toggle */}
      <div className="mt-8 flex flex-col items-center gap-2">
        <div className="inline-flex items-center rounded-full border border-gray-200 bg-white p-1 shadow-sm">
          {(['month', 'year'] as BillingInterval[]).map((iv) => (
            <button
              key={iv}
              type="button"
              onClick={() => setInterval(iv)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${interval === iv
                  ? 'bg-[#0a66c2] text-white shadow'
                  : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              {iv === 'month' ? 'Monthly' : 'Yearly'}
            </button>
          ))}
        </div>
        <p className="text-xs font-medium text-emerald-700">
          {interval === 'year'
            ? 'You save 2 months with yearly billing'
            : 'Switch to yearly billing and save 2 months'}
        </p>
      </div>

      {/* Plans grid */}
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {displayPlans.map((plan) => {
          const isSelected = selectedPlan === plan.tier
          const isCurrent = plan.tier === currentTier
          const isLoading = loading === plan.tier
          const price =
            interval === 'year' && plan.yearly != null ? plan.yearly : plan.monthly
          const unit = interval === 'year' ? '/year' : '/month'

          return (
            <div
              key={plan.tier}
              onClick={() => setSelectedPlan(plan.tier)}
              className={`relative flex flex-col rounded-2xl border-2 bg-white p-6 transition-all duration-200 cursor-pointer ${isCurrent
                  ? 'border-emerald-500 shadow-lg ring-1 ring-emerald-500/20'
                  : isSelected
                    ? 'border-[#0a66c2] shadow-xl'
                    : 'border-gray-200 shadow-sm hover:border-gray-300 hover:shadow-md'
                } ${plan.popular ? 'lg:-translate-y-2' : ''}`}
            >
              {plan.popular && !isCurrent && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-[#0a66c2] px-3.5 py-1 text-xs font-semibold text-white shadow">
                    <Sparkles className="h-3 w-3" />
                    Recommended
                  </span>
                </div>
              )}
              {isCurrent && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-600 px-3.5 py-1 text-xs font-semibold text-white shadow">
                    <ShieldCheck className="h-3 w-3" />
                    Current plan
                  </span>
                </div>
              )}

              <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
              <p className="mt-1 min-h-[2.5rem] text-sm text-gray-600">
                {plan.description}
              </p>

              <div className="mt-4 flex items-baseline">
                <span className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  ${price.toFixed(2).replace(/\.00$/, '')}
                </span>
                <span className="ml-1 text-sm text-gray-500">{unit}</span>
              </div>
              {interval === 'year' && plan.yearly != null && (
                <p className="mt-1 text-xs font-medium text-emerald-700">
                  Save ${(plan.monthly * 12 - plan.yearly).toFixed(2)} vs monthly
                </p>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  if (isLoading || managing) return
                  if (isCurrent) {
                    openBillingPortal()
                    return
                  }
                  startCheckout(plan.tier)
                }}
                disabled={isCurrent ? managing : isLoading}
                aria-label={
                  isCurrent ? `Manage ${plan.name} subscription` : `Buy ${plan.name}`
                }
                className={`mt-5 w-full rounded-full py-2.5 px-4 text-sm font-semibold transition-colors ${isCurrent
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : plan.popular
                      ? 'bg-[#0a66c2] text-white hover:bg-[#004182]'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  } disabled:opacity-60 flex items-center justify-center gap-2`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Redirecting to Stripe…
                  </>
                ) : isCurrent ? (
                  managing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Opening portal…
                    </>
                  ) : (
                    <>
                      <Settings2 className="h-4 w-4" />
                      Manage plan
                    </>
                  )
                ) : isFreeTier ? (
                  'Buy Premium'
                ) : (
                  'Switch to this plan'
                )}
              </button>

              <ul className="mt-6 space-y-2.5">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0a66c2]" />
                    <span className="text-sm leading-snug text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      {/* Errors */}
      {checkoutError && (
        <div className="mx-auto mt-8 flex max-w-lg items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="text-sm text-red-800">
            <p className="font-semibold">Checkout failed</p>
            <p className="mt-0.5">{checkoutError}</p>
            <button
              onClick={() => checkoutError && selectedPlan && startCheckout(selectedPlan)}
              className="mt-2 font-semibold underline hover:no-underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}
      {plansError && (
        <div className="mt-8 flex items-center justify-center gap-2 text-sm text-amber-700">
          <AlertCircle className="h-4 w-4" />
          Live plan pricing unavailable — showing standard plans.
        </div>
      )}

      {/* Trust footer */}
      <div className="mt-12 grid gap-4 text-center text-sm text-gray-600 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <ShieldCheck className="mx-auto h-5 w-5 text-[#0a66c2]" />
          <p className="mt-2 font-semibold text-gray-900">Secure payments</p>
          <p className="mt-1 text-xs">Processed by Stripe. We never see your card details.</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <Check className="mx-auto h-5 w-5 text-[#0a66c2]" />
          <p className="mt-2 font-semibold text-gray-900">Cancel anytime</p>
          <p className="mt-1 text-xs">
            Manage or cancel from your{' '}
            <a href="/settings/billing" className="text-[#0a66c2] hover:underline">
              billing settings
            </a>
            .
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <Sparkles className="mx-auto h-5 w-5 text-[#0a66c2]" />
          <p className="mt-2 font-semibold text-gray-900">Instant activation</p>
          <p className="mt-1 text-xs">Premium unlocks as soon as your payment is confirmed.</p>
        </div>
      </div>

      <p className="mt-8 text-center text-xs text-gray-500">
        Prices in USD. Payments are securely handled by Stripe and your membership
        activates automatically once payment is confirmed.
      </p>
    </div>
  )
}

// keep tier price map referenced for type-safety / future use
export { PRICE_BY_TIER }
