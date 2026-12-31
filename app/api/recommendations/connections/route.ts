/**
 * Connection Recommendations API
 * GET /api/recommendations/connections - Get recommended connections for user
 */

import { NextRequest, NextResponse } from 'next/server'
import { getConnectionRecommendations } from '@/lib/recommendations-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const { searchParams } = new URL(req.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)

  const recommendations = await getConnectionRecommendations(userId, limit)

  return NextResponse.json({
    success: true,
    recommendations,
    count: recommendations.length
  })
}

export const GET = withSecureRoute(handleGet, {
  requireAuth: true,
  methods: ['GET']
})
