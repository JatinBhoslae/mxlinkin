import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import {
  createCheckoutSession,
  STRIPE_PLANS,
  StripeConfigurationError,
  StripePlan,
} from '@/lib/stripe'
import { prisma } from '@/lib/db'
import { PaymentStatus } from '@prisma/client'

function resolveBaseUrl(req: NextRequest): string {
  let url = process.env.NEXT_PUBLIC_APP_URL
  if (!url) {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'localhost:3069'
    const isLocalhost = host.includes('localhost') || host.includes('127.0.0.1')
    const forwardedProto = req.headers.get('x-forwarded-proto')
    const proto = forwardedProto || (process.env.NODE_ENV === 'production' ? 'https' : (isLocalhost ? 'http' : 'https'))
    url = `${proto}://${host}`
  }
  return url.replace(/\/+$/, '')
}

/**
 * POST /api/payments/checkout - Create a Stripe Hosted Checkout session.
 *
 * Security:
 * - Requires authentication.
 * - The plan key is the ONLY client input; the Stripe Price ID and price are
 *   resolved server-side from STRIPE_PLANS and never trusted from the frontend.
 * - Creates a PENDING Payment record; premium is activated only by the
 *   Stripe webhook (checkout.session.completed).
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized. Please sign in to choose a subscription plan.' },
        { status: 401 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const { plan } = body

    // Validate plan key server-side.
    if (!plan || typeof plan !== 'string' || !(plan in STRIPE_PLANS)) {
      return NextResponse.json(
        { error: 'Invalid plan selected' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        premiumTier: true,
        subscriptions: {
          select: {
            stripeCustomerId: true,
            status: true,
            tier: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (user.premiumTier === plan) {
      return NextResponse.json(
        { error: 'You already have this subscription' },
        { status: 400 }
      )
    }

    const baseUrl = resolveBaseUrl(req)
    const planConfig = STRIPE_PLANS[plan as StripePlan]

    const checkoutSession = await createCheckoutSession(
      session.user.id,
      plan as StripePlan,
      `${baseUrl}/premium/success?session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
      `${baseUrl}/premium/canceled?plan=${plan}`,
      user?.email || session.user.email,
      user?.subscriptions?.stripeCustomerId
    )

    if (!checkoutSession?.url) {
      throw new Error('Stripe did not return a valid checkout session URL')
    }

    // Mark any previous pending payments for this user as canceled so a new
    // checkout always has exactly one pending record (duplicate prevention).
    await prisma.payment.updateMany({
      where: { userId: session.user.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.CANCELED },
    })

    await prisma.payment.create({
      data: {
        userId: session.user.id,
        amount: planConfig.price,
        currency: 'USD',
        status: PaymentStatus.PENDING,
        paymentMethod: 'STRIPE',
        stripePaymentId: checkoutSession.id,
        description: `${planConfig.name} subscription (pending checkout)`,
        metadata: { plan, checkoutSessionId: checkoutSession.id },
      },
    })

    return NextResponse.json({
      success: true,
      sessionId: checkoutSession.id,
      url: checkoutSession.url,
    })
  } catch (error) {
    console.error('Checkout session creation failed:', error)

    const errorName =
      error instanceof Error
        ? error.name
        : typeof error === 'object' && error !== null && 'name' in error
          ? error.name
          : undefined
    const isConfigError =
      error instanceof StripeConfigurationError ||
      errorName === 'StripeConfigurationError'
    if (isConfigError) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Payments unavailable' },
        { status: 503 }
      )
    }

    const message = error instanceof Error ? error.message : 'Failed to create checkout session'
    const errorStatus =
      typeof error === 'object' && error !== null && 'statusCode' in error
        ? error.statusCode
        : undefined
    const status = typeof errorStatus === 'number' && errorStatus >= 400 && errorStatus < 600
      ? errorStatus
      : 500

    return NextResponse.json(
      { error: message },
      { status }
    )
  }
}
