/**
 * Stream Analytics API
 * Endpoints for viewing detailed stream analytics and engagement metrics
 */

import { NextRequest, NextResponse } from 'next/server'
import { LiveStreamingService } from '@/lib/live-streaming-service'

const streamingService = new LiveStreamingService()

/**
 * GET /api/streams/[id]/analytics - Get stream analytics
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const streamId = id

    const analytics = await streamingService.getStreamAnalytics(streamId)

    return NextResponse.json({
      success: true,
      data: analytics
    })
  } catch (error: any) {
    console.error('Failed to fetch analytics:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch analytics' },
      { status: error.message?.includes('not found') ? 404 : 500 }
    )
  }
}
