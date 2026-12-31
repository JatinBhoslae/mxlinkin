/**
 * Trending Topics API
 * GET /api/recommendations/trending - Get trending topics (public endpoint)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getTrendingTopics } from '@/lib/recommendations-engine'
import { withBasicSecurity } from '@/lib/security-api-wrapper'

async function handleGet(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20)

  const topics = await getTrendingTopics(limit)

  return NextResponse.json({
    success: true,
    topics,
    count: topics.length,
    generatedAt: new Date().toISOString()
  })
}

export const GET = withBasicSecurity(handleGet)
