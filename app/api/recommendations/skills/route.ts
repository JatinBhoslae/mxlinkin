/**
 * Skill Recommendations API
 * GET /api/recommendations/skills - Get skill recommendations for user
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSkillRecommendations } from '@/lib/recommendations-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const { searchParams } = new URL(req.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20)

  const recommendations = await getSkillRecommendations(userId, limit)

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
