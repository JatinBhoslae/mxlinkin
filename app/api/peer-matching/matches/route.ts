/**
 * Peer Matching API
 * Endpoints for finding peer matches and creating study groups
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { PeerMatchingService, MatchCriteria } from '@/lib/peer-matching-service'

const matchingService = new PeerMatchingService()

/**
 * GET /api/peer-matching/matches - Find peer matches for current user
 * Query params:
 *   - courseIds?: string[] (comma-separated)
 *   - skillLevel?: BEGINNER | INTERMEDIATE | ADVANCED | EXPERT
 *   - maxDistance?: number (0-100)
 *   - limit?: number
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const courseIdsParam = searchParams.get('courseIds')
    const skillLevel = searchParams.get('skillLevel')
    const maxDistance = searchParams.get('maxDistance')
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50)

    const criteria: MatchCriteria = {
      userId: session.user.id,
      courseIds: courseIdsParam ? courseIdsParam.split(',') : undefined,
      skillLevel: skillLevel as any,
      maxDistance: maxDistance ? parseInt(maxDistance) : undefined
    }

    const matches = await matchingService.findPeerMatches(criteria, limit)

    return NextResponse.json({
      success: true,
      data: matches,
      count: matches.length
    })
  } catch (error) {
    console.error('Failed to find matches:', error)
    return NextResponse.json(
      { error: 'Failed to find matches' },
      { status: 500 }
    )
  }
}
