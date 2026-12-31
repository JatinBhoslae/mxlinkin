import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { stripe } from '@/lib/stripe'
import { PremiumTier } from '@prisma/client'

/**
 * GET /api/payments/membership-status?session_id=cs_xxx
 *
 * Used by the success page to resolve a PENDING state. This endpoint NEVER
 * activates Premium — the Stripe webhook is the single source of truth.
 * It only reports the current database state, optionally cross-checking with
 * Stripe (without granting anything).
 */
export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(req.url)
    const checkoutSessionId = url.searchParams.get('session_id')

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        premiumTier: true,
        premiumExpiresAt: true,
        subscriptions: {
          select: {
            status: true,
            tier: true,
            currentPeriodEnd: true,
            cancelAtPeriodEnd: true,
            stripeSubscriptionId: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const tier = user.premiumTier
    const paid = tier !== PremiumTier.FREE && !!user.premiumExpiresAt && user.premiumExpiresAt > new Date()

    let checkoutStatus: 'PENDING' | 'COMPLETED' | 'CANCELED' = paid ? 'COMPLETED' : 'PENDING'
    let planName: string | null = null
    let amountPaid: number | null = null

    // If we have a checkout session id, look it up in Stripe (server-side only)
    // to see whether payment has completed but the webhook hasn't landed yet.
    if (checkoutSessionId?.startsWith('cs_')) {
      try {
        const cs = await stripe.checkout.sessions.retrieve(checkoutSessionId, {
          // Ensure the session belongs to this user.
        })
        if (cs.client_reference_id !== session.user.id) {
          return NextResponse.json({ error: 'Session mismatch' }, { status: 403 })
        }
        const planKey = cs.metadata?.plan as keyof typeof import('@/lib/stripe').STRIPE_PLANS | undefined
        if (planKey) {
          const { STRIPE_PLANS } = await import('@/lib/stripe')
          planName = STRIPE_PLANS[planKey]?.name ?? null
        }
        if (cs.payment_status === 'paid') {
          checkoutStatus = 'COMPLETED'
          amountPaid = (cs.amount_total || 0) / 100
        } else if (cs.payment_status === 'unpaid' && cs.status === 'expired') {
          checkoutStatus = 'CANCELED'
        }
      } catch (err) {
        console.error('[membership-status] stripe lookup failed:', err)
      }
    }

    return NextResponse.json({
      status: checkoutStatus,
      tier,
      planName,
      amountPaid,
      premium: paid,
      expiresAt: user.premiumExpiresAt,
      subscription: user.subscriptions
        ? {
          status: user.subscriptions.status,
          tier: user.subscriptions.tier,
          currentPeriodEnd: user.subscriptions.currentPeriodEnd,
          cancelAtPeriodEnd: user.subscriptions.cancelAtPeriodEnd,
        }
        : null,
    })
  } catch (error) {
    console.error('[membership-status] error:', error)
    return NextResponse.json({ error: 'Failed to check membership status' }, { status: 500 })
  }
}
