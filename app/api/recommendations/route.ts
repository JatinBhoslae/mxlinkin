import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import {
  generateJobRecommendations,
  generateConnectionRecommendations,
  generateContentRecommendations,
  getRecommendations
} from '@/lib/recommendations'

/**
 * GET /api/recommendations - Get all recommendations for the user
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
    const type = searchParams.get('type') // 'jobs', 'connections', 'content', 'all'
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50)

    const recommendations: any = {}

    if (!type || type === 'all' || type === 'jobs') {
      recommendations.jobs = await generateJobRecommendations(session.user.id, limit)
    }

    if (!type || type === 'all' || type === 'connections') {
      recommendations.connections = await generateConnectionRecommendations(session.user.id, limit)
    }

    if (!type || type === 'all' || type === 'content') {
      recommendations.content = await generateContentRecommendations(session.user.id, limit)
    }

    return NextResponse.json({
      success: true,
      data: recommendations,
      userId: session.user.id
    })
  } catch (error) {
    console.error('Recommendations error:', error)
    return NextResponse.json(
        { error: 'Failed to generate recommendations' },
        { status: 500 }
      )
  }
}

/**
 * POST /api/recommendations - Generate new recommendations
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { type } = await req.json().catch(() => ({}))

    const recommendations: any = {}

    if (!type || type === 'jobs') {
      recommendations.jobs = await generateJobRecommendations(session.user.id, 10)
    }

    if (!type || type === 'connections') {
      recommendations.connections = await generateConnectionRecommendations(session.user.id, 15)
    }

    if (!type || type === 'content') {
      recommendations.content = await generateContentRecommendations(session.user.id, 20)
    }

    return NextResponse.json({
      success: true,
      data: recommendations
    })
  } catch (error) {
    console.error('Recommendations generation error:', error)
    return NextResponse.json(
        { error: 'Failed to generate recommendations' },
        { status: 500 }
      )
  }
}