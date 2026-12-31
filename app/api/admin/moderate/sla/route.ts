import { isAdminSession } from '@/lib/admin-helpers'
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getSLAMetrics } from '@/lib/moderation'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }
  if (!isAdminSession(session)) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  try {
    const metrics = await getSLAMetrics()
    return NextResponse.json(metrics)
  } catch (error) {
    console.error('Failed to fetch SLA metrics:', error)
    return NextResponse.json(
        { error: 'Failed to fetch metrics' },
        { status: 500 })
  }
}
