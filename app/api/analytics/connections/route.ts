/**
 * Connection Growth Analytics API
 * GET /api/analytics/connections - Get connection growth analytics
 */

import { NextRequest, NextResponse } from 'next/server'
import { getConnectionGrowth } from '@/lib/analytics-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const analytics = await getConnectionGrowth(userId)

  return NextResponse.json({
    success: true,
    analytics
  })
}

export const GET = withSecureRoute(handleGet, {
  requireAuth: true,
  methods: ['GET']
})
