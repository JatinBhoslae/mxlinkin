import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { streamAnalytics } from '@/lib/stream-analytics'

/**
 * GET /api/analytics/streams/[streamId]
 * Get analytics for a specific stream
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ streamId: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { streamId } = await params

    const data = await streamAnalytics.getStreamAnalytics(streamId)

    if (!data.analytics) {
      return NextResponse.json(
        { error: 'Analytics not found' },
        { status: 404 }
      )
    }

    // Calculate engagement scores for sessions
    const sessionsWithEngagement = data.sessions.map((session) => ({
      ...session,
      engagementScore: streamAnalytics.calculateEngagementScore(session),
    }))

    return NextResponse.json({
      analytics: data.analytics,
      sessions: sessionsWithEngagement,
    })
  } catch (error) {
    console.error('Failed to fetch analytics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    )
  }
}
