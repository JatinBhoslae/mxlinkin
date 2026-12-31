/**
 * Profile Analytics API
 * GET /api/analytics/profile - Get profile view analytics
 */

import { NextRequest, NextResponse } from 'next/server'
import { getProfileAnalytics } from '@/lib/analytics-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  try {
    const session = (req as any).session
    const userId = session.user.id

    const { searchParams } = new URL(req.url)
    const days = Math.min(parseInt(searchParams.get('days') || '30'), 90)

    const dateRange = {
      start: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
      end: new Date()
    }

    const analytics = await getProfileAnalytics(userId, dateRange)

    return NextResponse.json({
      success: true,
      analytics
    })
  } catch (error) {
    console.error("Error fetching profile analytics:", error)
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
