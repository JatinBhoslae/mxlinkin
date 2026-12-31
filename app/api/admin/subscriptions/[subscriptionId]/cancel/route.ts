import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { authorizeAdmin } from '@/lib/admin-helpers'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/admin/subscriptions/[subscriptionId]/cancel - Cancel a subscription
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

    const subscription = await prisma.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'CANCELED',
        canceledAt: new Date()
      }
    })

    // Update user's premium tier
    await prisma.user.update({
      where: { id: subscription.userId },
      data: {
        premiumTier: 'FREE'
      }
    })

    return NextResponse.json({ success: true, subscription })
  } catch (error) {
    console.error('Error canceling subscription:', error)
    return NextResponse.json(
        { error: 'Failed to cancel subscription' },
        { status: 500 }
      )
  }
}
