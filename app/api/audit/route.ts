import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { getAuditLog } from '@/lib/audit'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const limit = parseInt(searchParams.get('limit') || '100')

  try {
    const logs = await getAuditLog(session.user.id, limit)
    return NextResponse.json(logs)
  } catch (error) {
    console.error('Audit log fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch audit log' },
        { status: 500 })
  }
}
