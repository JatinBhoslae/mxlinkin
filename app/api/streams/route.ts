/**
 * Live Streaming API
 * Endpoints for scheduling, starting, and managing live streams
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { LiveStreamingService, StreamSchedule } from '@/lib/live-streaming-service'

const streamingService = new LiveStreamingService()

/**
 * POST /api/streams - Schedule a new live stream
 * Body:
 *   - courseId: string
 *   - title: string
 *   - description?: string
 *   - scheduledStartTime: ISO string
 *   - duration: number (in minutes)
 *   - allowChat?: boolean
 *   - allowReactions?: boolean
 *   - recordingEnabled?: boolean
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

    if (!body.courseId || !body.title || !body.scheduledStartTime || !body.duration) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const schedule: StreamSchedule = {
      courseId: body.courseId,
      title: body.title,
      description: body.description,
      scheduledStartTime: new Date(body.scheduledStartTime),
      duration: body.duration,
      instructorId: session.user.id,
      allowChat: body.allowChat !== false,
      allowReactions: body.allowReactions !== false,
      recordingEnabled: body.recordingEnabled !== false
    }

    const stream = await streamingService.scheduleStream(schedule)

    return NextResponse.json({
      success: true,
      data: stream
    }, { status: 201 })
  } catch (error) {
    console.error('Failed to schedule stream:', error)
    return NextResponse.json(
      { error: 'Failed to schedule stream' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/streams - List course streams
 * Query params:
 *   - courseId?: string
 *   - status?: SCHEDULED | LIVE | ENDED | ARCHIVED
 *   - limit?: number
 *   - offset?: number
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const courseId = searchParams.get('courseId')
    const status = searchParams.get('status')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')

    const where: Record<string, unknown> = {}
    if (courseId) {
      where.resourceId = courseId
      where.streamType = 'course'
    }
    if (status) {
      const statusMap: Record<string, Record<string, unknown>> = {
        SCHEDULED: { isActive: false, endedAt: null },
        LIVE: { isActive: true },
        ENDED: { isActive: false, endedAt: { not: null } },
      }
      Object.assign(where, statusMap[status] || {})
    }

    const [streams, total] = await Promise.all([
      prisma.liveStream.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          broadcaster: {
            select: { id: true, name: true, image: true },
          },
        },
      }),
      prisma.liveStream.count({ where }),
    ])

    return NextResponse.json({
      success: true,
      data: streams,
      pagination: { limit, offset, total, hasMore: offset + limit < total },
    })
  } catch (error) {
    console.error('Failed to fetch streams:', error)
    return NextResponse.json(
      { error: 'Failed to fetch streams' },
      { status: 500 }
    )
  }
}
