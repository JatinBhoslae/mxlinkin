import { NextRequest, NextResponse } from 'next/server'
import { processScheduledDeletions, applyDataRetention } from '@/lib/compliance'
import { processDeliveryQueue } from '@/lib/notifications'
import { publishScheduledPosts, getScheduledPostStats } from '@/lib/post-scheduling'

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  
  // Verify cron secret
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    // Run scheduled deletions
    await processScheduledDeletions()

    // Apply data retention policies
    await applyDataRetention()


    // Process notification delivery queue
    await processDeliveryQueue()

    // Publish scheduled posts
    const postStats = await publishScheduledPosts()
    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      posts: postStats
    })
  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
        { error: 'Failed to run cron job' },
        { status: 500 })
  }
}
