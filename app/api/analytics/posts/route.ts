/**
 * Post Analytics API
 * GET /api/analytics/posts/:postId - Get analytics for a specific post
 * GET /api/analytics/posts - Get analytics for user's posts
 */

import { NextRequest, NextResponse } from 'next/server'
import { getPostAnalytics, getUserPostsAnalytics } from '@/lib/analytics-engine'
import { withSecureRoute } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const session = (req as any).session
  const userId = session.user.id

  const { searchParams } = new URL(req.url)
  const postId = searchParams.get('postId')
  const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50)

  if (postId) {
    // Get analytics for specific post
    const analytics = await getPostAnalytics(postId)
    return NextResponse.json({
      success: true,
      analytics
    })
  } else {
    // Get analytics for all user posts
    const analytics = await getUserPostsAnalytics(userId, limit)
    return NextResponse.json({
      success: true,
      analytics,
      count: analytics.length
    })
  }
}

export const GET = withSecureRoute(handleGet, {
  requireAuth: true,
  methods: ['GET']
})
