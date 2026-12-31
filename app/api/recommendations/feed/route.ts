/**
 * Feed Recommendations API
 * GET /api/recommendations/feed - Get personalized feed for user
 */

import { NextRequest, NextResponse } from 'next/server'
import { getFeedRecommendations } from '@/lib/recommendations-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const { searchParams } = new URL(req.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)

  const posts = await getFeedRecommendations(userId, limit)

  return NextResponse.json({
    success: true,
    posts,
    count: posts.length
  })
}

export const GET = withSecureRoute(handleGet, {
  requireAuth: true,
  methods: ['GET']
})
