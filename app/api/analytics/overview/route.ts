import { NextRequest, NextResponse } from 'next/server'
import { computeAnalytics, requireSessionUserId } from '../utils'

export async function GET(req: NextRequest) {
  try {
    const userId = await requireSessionUserId()
    const { searchParams } = new URL(req.url)
    const type = (searchParams.get('type') || 'profile') as 'profile' | 'content' | 'jobs' | 'sales'
    const from = searchParams.get('from')
    const to = searchParams.get('to')

    const data = await computeAnalytics(type, userId, from, to)

    return NextResponse.json({ type, from, to, data })
  } catch (error) {
    console.error('Analytics overview error', error)
    const message = error instanceof Error ? error.message : 'Internal server error'
    return NextResponse.json(
        { error: message  },
        { status: message === 'Unauthorized' ? 401 : 500 })
  }
}
