import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import {
  getSubscription,
  cancelSubscription,
  resumeSubscription,
  updateSubscription,
  STRIPE_PLANS
} from '@/lib/stripe'
import { prisma } from '@/lib/db'
import type Stripe from 'stripe'

/**
 * GET /api/payments/subscription - Get current subscription details
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },

      select: {
        premiumTier: true,
        premiumExpiresAt: true,
        subscriptions: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 })
    }

    const userSubscription = user.subscriptions

    // If user has no subscription, return basic info
    if (!userSubscription?.stripeSubscriptionId) {
      return NextResponse.json({
        tier: user.premiumTier,
        expiresAt: user.premiumExpiresAt,
        subscription: null
      })
    }

    // Fetch full subscription details from Stripe
    const stripeSubscription: Stripe.Subscription | null = await getSubscription(userSubscription.stripeSubscriptionId)

    if (!stripeSubscription) {
      return NextResponse.json({
        tier: user.premiumTier,
        expiresAt: user.premiumExpiresAt,
        subscription: null
      })
    }

    return NextResponse.json({
      tier: user.premiumTier,
      expiresAt: user.premiumExpiresAt,
      subscription: {
        id: stripeSubscription.id,
        status: stripeSubscription.status,
        // @ts-expect-error Stripe type vs Prisma type conflict
        currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
        // @ts-expect-error Stripe type vs Prisma type conflict
        currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
        cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
        cancelAt: stripeSubscription.cancel_at
          ? new Date(stripeSubscription.cancel_at * 1000)
          : null,
        priceId: stripeSubscription.items.data[0]?.price.id,
        amount: stripeSubscription.items.data[0]?.price.unit_amount || 0,
        currency: stripeSubscription.items.data[0]?.price.currency || 'usd'
      }
    })
  } catch (error) {
    console.error('Get subscription failed:', error)
    return NextResponse.json(
        { error: 'Failed to retrieve subscription' },
        { status: 500 }
      )
  }
}

/**
 * DELETE /api/payments/subscription - Cancel subscription
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const immediate = searchParams.get('immediate') === 'true'

    const userSubscription = await prisma.subscription.findUnique({
      where: { userId: session.user.id },
      select: { stripeSubscriptionId: true }
    })

    if (!userSubscription?.stripeSubscriptionId) {
      return NextResponse.json(
        { error: 'No active subscription' },
        { status: 404 }
      )
    }

    const stripeSubscription = await cancelSubscription(
      userSubscription.stripeSubscriptionId,
      immediate
    )

    return NextResponse.json({
      success: true,
      subscription: {
        id: stripeSubscription.id,
        status: stripeSubscription.status,
        cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
        cancelAt: stripeSubscription.cancel_at
          ? new Date(stripeSubscription.cancel_at * 1000)
          : null
      }
    })
  } catch (error) {
    console.error('Cancel subscription failed:', error)
    return NextResponse.json(
        { error: 'Failed to cancel subscription' },
        { status: 500 }
      )
  }
}

/**
 * PATCH /api/payments/subscription - Update subscription (upgrade/downgrade or resume)
 */
export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { action, newPlan } = body

    const userSubscription = await prisma.subscription.findUnique({
      where: { userId: session.user.id },
      select: { stripeSubscriptionId: true }
    })

    if (!userSubscription?.stripeSubscriptionId) {
      return NextResponse.json(
        { error: 'No active subscription' },
        { status: 404 }
      )
    }

    // Handle resume action
    if (action === 'resume') {
      const stripeSubscription = await resumeSubscription(userSubscription.stripeSubscriptionId)
      return NextResponse.json({
        success: true,
        subscription: {
          id: stripeSubscription.id,
          status: stripeSubscription.status,
          cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end
        }
      })
    }

    // Handle plan change (upgrade/downgrade)
    if (action === 'change' && newPlan) {
      const plan = STRIPE_PLANS[newPlan as keyof typeof STRIPE_PLANS]
      if (!plan) {
        return NextResponse.json(
        { error: 'Invalid plan' },
        { status: 400 })
      }

      const stripeSubscription = await updateSubscription(
        userSubscription.stripeSubscriptionId,
        newPlan as keyof typeof STRIPE_PLANS
      )

      return NextResponse.json({
        success: true,
        subscription: {
          id: stripeSubscription.id,
          status: stripeSubscription.status,
          priceId: stripeSubscription.items.data[0]?.price.id,
          amount: stripeSubscription.items.data[0]?.price.unit_amount || 0
        }
      })
    }

    return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 })
  } catch (error) {
    console.error('Update subscription failed:', error)
    return NextResponse.json(
        { error: 'Failed to update subscription' },
        { status: 500 }
      )
  }
}
