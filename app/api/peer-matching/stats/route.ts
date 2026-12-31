/**
 * Peer Matching Statistics API
 * Endpoints for viewing matching and group collaboration statistics
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { PeerMatchingService } from '@/lib/peer-matching-service'

const matchingService = new PeerMatchingService()

/**
 * GET /api/peer-matching/stats - Get peer matching statistics for current user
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

    const stats = await matchingService.getMatchStatistics(session.user.id)

    return NextResponse.json({
      success: true,
      data: stats
    })
  } catch (error) {
    console.error('Failed to get statistics:', error)
    return NextResponse.json(
      { error: 'Failed to get statistics' },
      { status: 500 }
    )
  }
}
