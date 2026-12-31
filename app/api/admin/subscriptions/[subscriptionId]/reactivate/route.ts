import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { authorizeAdmin } from '@/lib/admin-helpers'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/admin/subscriptions/[subscriptionId]/reactivate - Reactivate a subscription
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ subscriptionId: string }> },
) {
  try {
    const session = await auth()

    // Check admin access
    const authError = authorizeAdmin(session)
    if (authError) {
      return NextResponse.json(
        { error: authError.error  },
        { status: authError.status })
    }

    const { subscriptionId } = await params

    const subscription = await prisma.subscription.findUnique({
      where: { id: subscriptionId }
    })

    if (!subscription) {
      return NextResponse.json(
        { error: 'Subscription not found' },
        { status: 404 }
      )
    }

    // Calculate new period (1 month from now)
    const currentPeriodStart = new Date()
    const currentPeriodEnd = new Date()
    currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + 1)

    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'ACTIVE',
        canceledAt: null,
        currentPeriodStart,
        currentPeriodEnd
      }
    })

    // Update user's premium tier
    await prisma.user.update({
      where: { id: subscription.userId },
      data: {
        premiumTier: subscription.tier
      }
    })

    return NextResponse.json({ success: true, subscription: updatedSubscription })
  } catch (error) {
    console.error('Error reactivating subscription:', error)
    return NextResponse.json(
        { error: 'Failed to reactivate subscription' },
        { status: 500 }
      )
  }
}
