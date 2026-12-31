/**
 * Study Groups API
 * Endpoints for creating and managing study groups
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { PeerMatchingService, StudyGroupType, LearningStyle } from '@/lib/peer-matching-service'
import { prisma } from '@/lib/db'

const matchingService = new PeerMatchingService()

/**
 * POST /api/peer-matching/groups - Create a study group
 * Body:
 *   - name: string
 *   - description: string
 *   - type: STUDY_GROUP | LEARNING_CIRCLE | PROJECT_TEAM | MENTORSHIP | PEER_REVIEW
 *   - memberIds: string[]
 *   - courseId?: string
 *   - goals: string[]
 *   - maxMembers?: number
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()

    if (!body.name || !body.description || !body.type || !body.memberIds || !body.goals) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const group = await matchingService.createStudyGroup(
      body.type as StudyGroupType,
      session.user.id,
      body.memberIds,
      {
        name: body.name,
        description: body.description,
        courseId: body.courseId,
        goals: body.goals,
        maxMembers: body.maxMembers || 10,
        schedule: body.schedule
      }
    )

    return NextResponse.json({
      success: true,
      data: group
    }, { status: 201 })
  } catch (error) {
    console.error('Failed to create group:', error)
    return NextResponse.json(
      { error: 'Failed to create group' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/peer-matching/groups - Get list of study groups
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

    // Query groups where the user is a member (members is a JSON array)
    const allGroups = await prisma.studyGroup.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });

    // Filter to groups containing current user
    const userGroups = allGroups.filter((g: any) => {
      const members = Array.isArray(g.members) ? g.members : [];
      return members.includes(session.user!.id) || g.leader === session.user!.id;
    });

    return NextResponse.json({
      success: true,
      data: userGroups,
    })
  } catch (error) {
    console.error('Failed to fetch groups:', error)
    return NextResponse.json(
      { error: 'Failed to fetch groups' },
      { status: 500 }
    )
  }
}
