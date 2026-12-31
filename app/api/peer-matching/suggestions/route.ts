/**
 * Group Member Suggestions API
 * Endpoints for getting suggested members for study groups
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { PeerMatchingService, StudyGroupType } from '@/lib/peer-matching-service'

const matchingService = new PeerMatchingService()

/**
 * GET /api/peer-matching/suggestions - Get suggested members for a study group
 * Query params:
 *   - groupType: STUDY_GROUP | LEARNING_CIRCLE | PROJECT_TEAM | MENTORSHIP | PEER_REVIEW
 *   - courseId?: string
 *   - groupSize?: number (default 4)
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
    const groupType = searchParams.get('groupType') as StudyGroupType
    const courseId = searchParams.get('courseId') || undefined
    const groupSize = parseInt(searchParams.get('groupSize') || '4')

    if (!groupType) {
      return NextResponse.json(
        { error: 'groupType parameter is required' },
        { status: 400 }
      )
    }

    const suggestedMembers = await matchingService.suggestGroupMembers(
      session.user.id,
      groupType,
      courseId,
      groupSize
    )

    return NextResponse.json({
      success: true,
      data: suggestedMembers,
      count: suggestedMembers.length
    })
  } catch (error) {
    console.error('Failed to get suggestions:', error)
    return NextResponse.json(
      { error: 'Failed to get suggestions' },
      { status: 500 }
    )
  }
}
