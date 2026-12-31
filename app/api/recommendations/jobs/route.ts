/**
 * Job Recommendations API
 * GET /api/recommendations/jobs - Get job recommendations for user
 */

import { NextRequest, NextResponse } from 'next/server'
import { getJobRecommendations } from '@/lib/recommendations-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const { searchParams } = new URL(req.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)

  const recommendations = await getJobRecommendations(userId, limit)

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
