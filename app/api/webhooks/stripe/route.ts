import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import {
  constructWebhookEvent,
  stripe,
  resolvePlanByPriceId,
  StripePlan,
} from '@/lib/stripe'
import { prisma } from '@/lib/db'
import { PremiumTier, SubscriptionStatus, PaymentStatus } from '@prisma/client'

/**
 * POST /api/webhooks/stripe - The single source of truth for payment verification.
 *
 * Premium membership is activated ONLY here, after a verified Stripe event.
 * Success/cancellation pages never activate Premium by themselves; they only
 * reflect what this webhook has already written to the database.
 *
 * Handles:
 * - checkout.session.completed        : activate membership
 * - customer.subscription.created     : record subscription
 * - customer.subscription.updated     : renewals, plan changes, cancellation-at-period-end
 * - customer.subscription.deleted     : cancellation / expiration
 * - invoice.payment_succeeded         : renewal payments -> extend premiumExpiresAt
 * - invoice.payment_failed            : failed payments -> mark PAYMENT_FAILED
 */

const TIER_BY_PLAN: Record<StripePlan, PremiumTier> = {
  PREMIUM: PremiumTier.PREMIUM,
  BUSINESS: PremiumTier.BUSINESS,
  SALES_NAVIGATOR: PremiumTier.SALES_NAVIGATOR,
  RECRUITER_LITE: PremiumTier.RECRUITER_LITE,
}

/** Resolve the paid tier for a price id — always derived server-side. */
async function tierForPriceId(priceId: string | null | undefined): Promise<PremiumTier | null> {
  if (!priceId) return null
  const plan = await resolvePlanByPriceId(priceId)
  return plan ? TIER_BY_PLAN[plan] : null
}

/** Extract the subscription id from an invoice (handles both old and new API shapes). */
function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const legacy = (invoice as unknown as { subscription?: string | { id?: string } }).subscription
  if (typeof legacy === 'string') return legacy
  if (legacy && typeof legacy === 'object' && legacy.id) return legacy.id
  const parent = (invoice as unknown as {
    parent?: { subscription_details?: { subscription?: string } }
  }).parent?.subscription_details?.subscription
  if (parent) return parent
  return (invoice.lines?.data?.[0] as unknown as { subscription?: string } | undefined)?.subscription ?? null
}

/** Map a Stripe subscription status to our Prisma SubscriptionStatus. */
function mapStatus(stripeStatus: string): SubscriptionStatus {
  switch (stripeStatus) {
    case 'active':
      return SubscriptionStatus.ACTIVE
    case 'trialing':
      return SubscriptionStatus.ACTIVE
    case 'past_due':
    case 'unpaid':
      return SubscriptionStatus.PAYMENT_FAILED
    case 'canceled':
    case 'incomplete_expired':
      return SubscriptionStatus.CANCELED
    default:
      return SubscriptionStatus.ACTIVE
  }
}

function periodStartEnd(sub: Stripe.Subscription): { start: Date; end: Date } {
  // apiVersion 2025-12-15.clover: periods live on the subscription item
  const item = sub.items.data[0] as unknown as {
    current_period_start?: number
    current_period_end?: number
  }
  // Fallback for older shapes
  const legacy = sub as unknown as {
    current_period_start?: number
    current_period_end?: number
  }
  const startSec = item.current_period_start ?? legacy.current_period_start
  const endSec = item.current_period_end ?? legacy.current_period_end
  return {
    start: startSec ? new Date(startSec * 1000) : new Date(),
    end: endSec ? new Date(endSec * 1000) : new Date(Date.now() + 30 * 864e5),
  }
}

function premiumStillValid(
  status: SubscriptionStatus,
  periodEnd: Date,
  tier: PremiumTier
): { premiumTier: PremiumTier; premiumExpiresAt: Date | null } {
  // Active subscriptions keep the user premium until the period ends.
  if (
    (status === SubscriptionStatus.ACTIVE ||
      status === SubscriptionStatus.PAYMENT_FAILED) &&
    tier !== PremiumTier.FREE
  ) {
    return { premiumTier: tier, premiumExpiresAt: periodEnd }
  }
  // Grace: keep premium until period end on first failed payment, then it
  // expires naturally via premiumExpiresAt.
  if (status === SubscriptionStatus.CANCELED || status === SubscriptionStatus.EXPIRED) {
    const stillInPeriod = periodEnd > new Date()
    return {
      premiumTier: stillInPeriod ? tier : PremiumTier.FREE,
      premiumExpiresAt: stillInPeriod ? periodEnd : new Date(),
    }
  }
  return { premiumTier: PremiumTier.FREE, premiumExpiresAt: null }
}

/** Upsert the Subscription record and mirror tier onto the User. */
async function syncSubscription(opts: {
  userId: string
  tier: PremiumTier
  stripeCustomerId: string
  stripeSubscriptionId: string
  stripePriceId: string | null
  status: SubscriptionStatus
  periodStart: Date
  periodEnd: Date
  cancelAtPeriodEnd: boolean
  canceledAt: Date | null
}) {
  const {
    userId,
    tier,
    stripeCustomerId,
    stripeSubscriptionId,
    stripePriceId,
    status,
    periodStart,
    periodEnd,
    cancelAtPeriodEnd,
    canceledAt,
  } = opts

  const sub = await prisma.subscription.upsert({
    where: { userId },
    create: {
      userId,
      tier,
      status,
      stripeCustomerId,
      stripeSubscriptionId,
      stripePriceId,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd,
      canceledAt,
    },
    update: {
      tier,
      status,
      stripeCustomerId,
      stripeSubscriptionId,
      stripePriceId,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd,
      canceledAt,
    },
  })

  const access = premiumStillValid(status, periodEnd, tier)
  await prisma.user.update({
    where: { id: userId },
    data: {
      premiumTier: access.premiumTier,
      premiumExpiresAt: access.premiumExpiresAt,
    },
  })

  return sub
}

async function handleCheckoutComplete(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId
  if (!userId) {
    console.error('[stripe-webhook] checkout.session.completed without userId metadata')
    return
  }

  // Expire any stale pending Payment rows for this checkout session.
  await prisma.payment.updateMany({
    where: { userId, status: PaymentStatus.PENDING },
    data: { status: PaymentStatus.CANCELED },
  })

  // Subscription mode (the only mode our checkout uses).
  const subscriptionId = typeof session.subscription === 'string' ? session.subscription : session.subscription?.id
  if (subscriptionId) {
    const sub = await stripe.subscriptions.retrieve(subscriptionId)
    const priceId = sub.items.data[0]?.price.id ?? null
    const tier = (await tierForPriceId(priceId)) ?? PremiumTier.PREMIUM
    const { start, end } = periodStartEnd(sub)
    const status = mapStatus(sub.status)

    await syncSubscription({
      userId,
      tier,
      stripeCustomerId: sub.customer as string,
      stripeSubscriptionId: sub.id,
      stripePriceId: priceId,
      status,
      periodStart: start,
      periodEnd: end,
      cancelAtPeriodEnd: sub.cancel_at_period_end,
      canceledAt: sub.canceled_at ? new Date(sub.canceled_at * 1000) : null,
    })

    // Record the completed payment.
    const item = sub.items.data[0]
    await prisma.payment.upsert({
      where: { stripePaymentId: sub.latest_invoice as string || session.id },
      create: {
        userId,
        amount: item.price.unit_amount ? item.price.unit_amount / 100 : 0,
        currency: (item.price.currency || 'usd').toUpperCase(),
        status: PaymentStatus.COMPLETED,
        paymentMethod: 'STRIPE',
        stripePaymentId: (sub.latest_invoice as string) || session.id,
        description: `${tier} subscription via Stripe Checkout`,
        metadata: { plan: session.metadata?.plan, sessionId: session.id },
      },
      update: { status: PaymentStatus.COMPLETED },
    })

    console.log(`[stripe-webhook] checkout completed: user=${userId} tier=${tier} until=${end.toISOString()}`)
    return
  }

  // One-time (non-subscription) payment — record it but never grant tier without a price match.
  const priceId = session.line_items?.data?.[0]?.price?.id ?? null
  const tier = await tierForPriceId(priceId)
  await prisma.payment.create({
    data: {
      userId,
      amount: (session.amount_total || 0) / 100,
      currency: (session.currency || 'usd').toUpperCase(),
      status: PaymentStatus.COMPLETED,
      paymentMethod: 'STRIPE',
      stripePaymentId: session.payment_intent as string || session.id,
      description: 'One-time payment via Stripe Checkout',
      metadata: { plan: session.metadata?.plan, sessionId: session.id },
    },
  })
  if (tier) {
    // Only known one-time price ids could ever grant a tier (none configured today).
    console.warn(`[stripe-webhook] one-time payment with known price ${priceId}; no subscription created`)
  }
}

async function handleSubscriptionChange(subscription: Stripe.Subscription) {
  const priceId = subscription.items.data[0]?.price.id ?? null
  const tier = await tierForPriceId(priceId)
  if (!tier) {
    console.error(`[stripe-webhook] unknown price id on subscription ${subscription.id}: ${priceId}`)
    return
  }

  // Resolve user by subscription record, or via checkout metadata, or via customer.
  let userId = subscription.metadata?.userId as string | undefined
  if (!userId) {
    const existing = await prisma.subscription.findFirst({
      where: { stripeSubscriptionId: subscription.id },
      select: { userId: true },
    })
    userId = existing?.userId
  }
  if (!userId) {
    const byCustomer = await prisma.subscription.findFirst({
      where: { stripeCustomerId: subscription.customer as string },
      select: { userId: true },
    })
    userId = byCustomer?.userId
  }
  if (!userId) {
    console.error(`[stripe-webhook] no user found for subscription ${subscription.id}`)
    return
  }

  const { start, end } = periodStartEnd(subscription)
  const status = mapStatus(subscription.status)

  await syncSubscription({
    userId,
    tier,
    stripeCustomerId: subscription.customer as string,
    stripeSubscriptionId: subscription.id,
    stripePriceId: priceId,
    status,
    periodStart: start,
    periodEnd: end,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null,
  })

  console.log(`[stripe-webhook] subscription ${subscription.id} -> status=${status} tier=${tier} until=${end.toISOString()}`)
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const existing = await prisma.subscription.findFirst({
    where: {
      OR: [
        { stripeSubscriptionId: subscription.id },
        { stripeCustomerId: subscription.customer as string },
      ],
    },
    orderBy: { updatedAt: 'desc' },
  })

  if (existing) {
    await prisma.subscription.update({
      where: { id: existing.id },
      data: {
        status: SubscriptionStatus.CANCELED,
        canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : new Date(),
      },
    })
    // Immediate revoke: the subscription is deleted only after the paid period
    // ends or the user cancels outright.
    await prisma.user.update({
      where: { id: existing.userId },
      data: {
        premiumTier: PremiumTier.FREE,
        premiumExpiresAt: new Date(),
      },
    })
    console.log(`[stripe-webhook] subscription deleted: user=${existing.userId} -> FREE`)
  } else {
    // Customer exists in Stripe but we never recorded the subscription.
    const customer = await stripe.customers.retrieve(subscription.customer as string)
    if (customer.deleted || !customer.metadata?.userId) {
      console.error(`[stripe-webhook] deletion for unknown subscription ${subscription.id}`)
      return
    }
    await prisma.user.update({
      where: { id: customer.metadata.userId },
      data: { premiumTier: PremiumTier.FREE, premiumExpiresAt: new Date() },
    })
  }
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
  const subscriptionId = invoiceSubscriptionId(invoice)

  if (!subscriptionId) {
    // One-time invoice; ignore for membership purposes.
    return
  }

  const existing = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId: subscriptionId },
  })
  if (!existing) {
    // New subscription where the invoice arrived before our subscription event.
    const sub = await stripe.subscriptions.retrieve(subscriptionId)
    await handleSubscriptionChange(sub)
    return
  }

  // Renewal: extend the period. status stays/becomes ACTIVE.
  await prisma.subscription.update({
    where: { id: existing.id },
    data: {
      status: SubscriptionStatus.ACTIVE,
      currentPeriodEnd: new Date(invoice.period_end * 1000) > existing.currentPeriodEnd
        ? new Date(invoice.period_end * 1000)
        : existing.currentPeriodEnd,
    },
  })
  await prisma.user.update({
    where: { id: existing.userId },
    data: {
      premiumExpiresAt: new Date(invoice.period_end * 1000) > existing.currentPeriodEnd
        ? new Date(invoice.period_end * 1000)
        : existing.currentPeriodEnd,
      premiumTier: existing.tier,
    },
  })

  // Record the renewal payment.
  await prisma.payment.upsert({
    where: { stripePaymentId: invoice.id },
    create: {
      userId: existing.userId,
      amount: invoice.amount_paid / 100,
      currency: (invoice.currency || 'usd').toUpperCase(),
      status: PaymentStatus.COMPLETED,
      paymentMethod: 'STRIPE',
      stripePaymentId: invoice.id,
      description: `${existing.tier} renewal`,
      metadata: { invoiceId: invoice.id, subscriptionId },
    },
    update: { status: PaymentStatus.COMPLETED },
  })

  console.log(`[stripe-webhook] renewal payment succeeded: user=${existing.userId}`)
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  const subscriptionId = invoiceSubscriptionId(invoice)

  const existing = subscriptionId
    ? await prisma.subscription.findFirst({ where: { stripeSubscriptionId: subscriptionId } })
    : null
  if (!existing) return

  await prisma.subscription.update({
    where: { id: existing.id },
    data: { status: SubscriptionStatus.PAYMENT_FAILED },
  })

  await prisma.payment.upsert({
    where: { stripePaymentId: invoice.id },
    create: {
      userId: existing.userId,
      amount: invoice.amount_due / 100,
      currency: (invoice.currency || 'usd').toUpperCase(),
      status: PaymentStatus.FAILED,
      paymentMethod: 'STRIPE',
      stripePaymentId: invoice.id,
      description: `${existing.tier} renewal (failed)`,
      metadata: { invoiceId: invoice.id, subscriptionId, failureReason: invoice.last_finalization_error?.message || null },
    },
    update: { status: PaymentStatus.FAILED },
  })

  console.log(`[stripe-webhook] payment failed: user=${existing.userId} (grace until period end)`)
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get('stripe-signature')
  const secret = process.env.STRIPE_WEBHOOK_SECRET

  if (!signature || !secret) {
    console.error('[stripe-webhook] missing signature or STRIPE_WEBHOOK_SECRET')
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = constructWebhookEvent(body, signature, secret)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[stripe-webhook] signature verification failed:', message)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutComplete(event.data.object as Stripe.Checkout.Session)
        break
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionChange(event.data.object as Stripe.Subscription)
        break
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice)
        break
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice)
        break
      default:
        console.log(`[stripe-webhook] unhandled event type: ${event.type}`)
    }
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('[stripe-webhook] processing error:', error)
    // 500 so Stripe retries; all handlers are idempotent (upsert-based).
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
