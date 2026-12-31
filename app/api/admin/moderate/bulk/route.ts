import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getModerationQueue, bulkResolveModerationItems, getSLAMetrics } from '@/lib/moderation'
import { requireAdmin } from '@/lib/admin-rbac'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const rbac = await requireAdmin(session.user.id)
  if (rbac) {
    return NextResponse.json({ error: rbac.error }, { status: rbac.status })
  }
  
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') as any
  const limit = parseInt(searchParams.get('limit') || '50')

  try {
    const queue = await getModerationQueue(status, limit)
    return NextResponse.json(queue)
  } catch (error) {
    console.error('Failed to fetch moderation queue:', error)
    return NextResponse.json(
        { error: 'Failed to fetch queue' },
        { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const rbac = await requireAdmin(session.user.id)
  if (rbac) {
    return NextResponse.json({ error: rbac.error }, { status: rbac.status })
  }

  try {
    const { queueIds, action, reason } = await req.json()

    if (!queueIds || !Array.isArray(queueIds)) {
      return NextResponse.json(
        { error: 'Invalid queue IDs' },
        { status: 400 })
    }

    const results = await bulkResolveModerationItems(
      queueIds,
      session.user.id,
      action,
      reason
    )

    return NextResponse.json({ success: true, results })
  } catch (error) {
    console.error('Bulk moderation error:', error)
    return NextResponse.json(
        { error: 'Failed to process bulk action' },
        { status: 500 })
  }
}
