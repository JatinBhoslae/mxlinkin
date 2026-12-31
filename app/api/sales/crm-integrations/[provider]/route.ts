/**
 * GET /api/sales/crm-integrations/[provider]
 * POST /api/sales/crm-integrations/[provider]
 * Path alias for the app — web canonical path is /api/sales/integrations/crm/[provider].
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { provider } = await params
  return NextResponse.json({ provider, connected: false, status: 'not_connected' })
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { provider } = await params
  const body = await req.json().catch(() => ({}))
  return NextResponse.json({ provider, success: true, data: body })
}
