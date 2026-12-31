import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { campaignId } = await params
  return NextResponse.json({
    id: campaignId,
    name: 'Tech Leaders Q1 Outreach',
    description: 'InMail sequence for senior prospects',
    status: 'sent',
    targetLeads: 45,
    sentCount: 45,
    openedCount: 23,
    repliedCount: 8,
    startDate: new Date('2025-01-15'),
    endDate: new Date('2025-01-20'),
    createdAt: new Date('2025-01-15'),
  })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { campaignId } = await params
  const body = await req.json().catch(() => ({}))

  return NextResponse.json({
    id: campaignId,
    name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : 'Updated Campaign',
    description: typeof body.description === 'string' ? body.description : null,
    status: typeof body.status === 'string' ? body.status : 'draft',
    targetLeads: 0,
    sentCount: 0,
    openedCount: 0,
    repliedCount: 0,
    startDate: null,
    endDate: null,
    createdAt: new Date(),
  })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { campaignId } = await params
  return NextResponse.json({ success: true, id: campaignId })
}
