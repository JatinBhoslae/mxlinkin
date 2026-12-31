/**
 * Dashboard Analytics API
 * GET /api/analytics/dashboard - Get comprehensive dashboard analytics
 */

import { NextRequest, NextResponse } from 'next/server'
import { getDashboardAnalytics } from '@/lib/analytics-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  try {
    const session = (req as any).session  
    const userId = session.user.id

    const analytics = await getDashboardAnalytics(userId)

    return NextResponse.json({
      success: true,
      analytics
    })
  } catch (error) {
    console.error("Error fetching dashboard analytics:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

export const GET = withSecureRoute(handleGet, {
  requireAuth: true,
  methods: ['GET']
})
