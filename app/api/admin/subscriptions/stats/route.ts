import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { authorizeAdmin } from '@/lib/admin-helpers'
import { NextResponse } from 'next/server'

// Pricing per tier (monthly, in cents)
const TIER_PRICING = {
  PREMIUM: 2999,        // $29.99
  BUSINESS: 5999,       // $59.99
  SALES_NAVIGATOR: 7999, // $79.99
  RECRUITER_LITE: 9999,  // $99.99
}

// GET /api/admin/subscriptions/stats - Get subscription statistics
export async function GET() {
  try {
    const session = await auth()

    // Check admin access
    const authError = authorizeAdmin(session)
    if (authError) {
      return NextResponse.json(
        { error: authError.error  },
        { status: authError.status })
    }

    // Get total subscriptions
    const total = await prisma.subscription.count()

    // Get active subscriptions
    const active = await prisma.subscription.count({
      where: { status: 'ACTIVE' }
    })

    // Get canceled subscriptions
    const canceled = await prisma.subscription.count({
      where: { status: 'CANCELED' }
    })

    // Get payment failed subscriptions
    const pastDue = await prisma.subscription.count({
      where: { status: 'PAYMENT_FAILED' }
    })

    // Get subscriptions by tier
    const byTier = await prisma.subscription.groupBy({
      by: ['tier'],
      _count: true
    })

    const tierCounts = byTier.reduce((acc, item) => {
      acc[item.tier] = item._count
      return acc
    }, {} as Record<string, number>)

    // Calculate monthly revenue (active subscriptions only)
    const activeSubscriptions = await prisma.subscription.findMany({
      where: { status: 'ACTIVE' },
      select: { tier: true }
    })

    const monthlyRevenue = activeSubscriptions.reduce((sum, sub) => {
      return sum + (TIER_PRICING[sub.tier as keyof typeof TIER_PRICING] || 0)
    }, 0) / 100 // Convert from cents to dollars

    // Total revenue (all-time, simplified calculation)
    const totalRevenue = monthlyRevenue * 12 // This is a simplified estimate

    return NextResponse.json({
      total,
      active,
      canceled,
      pastDue,
      byTier: tierCounts,
      revenue: {
        monthly: Math.round(monthlyRevenue),
        total: Math.round(totalRevenue)
      }
    })
  } catch (error) {
    console.error('Error fetching subscription stats:', error)
    return NextResponse.json(
        { error: 'Failed to fetch subscription stats' },
        { status: 500 }
      )
  }
}
