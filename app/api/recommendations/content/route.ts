import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { generateContentRecommendations, saveRecommendation } from '@/lib/recommendations'

/**
 * GET /api/recommendations/content - Get content recommendations
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)

    const recommendations = await generateContentRecommendations(session.user.id, limit)

    // Save recommendations
    for (const rec of recommendations) {
      await saveRecommendation(session.user.id, 'CONTENT', rec.postId, rec.relevance)
    }

    return NextResponse.json({
      success: true,
      data: recommendations,
      count: recommendations.length
    })
  } catch (error) {
    console.error('Content recommendations error:', error)
    return NextResponse.json(
        { error: 'Failed to generate content recommendations' },
        { status: 500 }
      )
  }
}
