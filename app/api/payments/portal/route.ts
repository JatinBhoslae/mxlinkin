import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { createBillingPortalSession } from '@/lib/stripe'
import { prisma } from '@/lib/db'

/**
 * POST /api/payments/portal - Create a billing portal session
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    // Get user's subscription and Stripe customer ID
    const subscription = await prisma.subscription.findUnique({
      where: { userId: session.user.id },
      select: { stripeCustomerId: true }
    })

    if (!subscription?.stripeCustomerId) {
      return NextResponse.json(
        { error: 'No billing account found' },
        { status: 404 }
      )
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const portalSession = await createBillingPortalSession(
      subscription.stripeCustomerId,
      `${baseUrl}/settings/billing`
    )

    return NextResponse.json({
      success: true,
      url: portalSession.url
    })
  } catch (error) {
    console.error('Portal session creation failed:', error)
    return NextResponse.json(
        { error: 'Failed to create billing portal session' },
        { status: 500 }
      )
  }
}
