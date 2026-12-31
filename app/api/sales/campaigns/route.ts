import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  const campaigns = [
    {
      id: 'campaign-1',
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
    },
  ]

  const filtered = status ? campaigns.filter((campaign) => campaign.status === status) : campaigns
  return NextResponse.json(filtered)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json().catch(() => null)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''

  if (!name) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 })
  }

  return NextResponse.json(
    {
      id: `campaign-${Date.now()}`,
      name,
      description: typeof body?.description === 'string' ? body.description : null,
      status: 'draft',
      targetLeads: 0,
      sentCount: 0,
      openedCount: 0,
      repliedCount: 0,
      startDate: null,
      endDate: null,
      createdAt: new Date(),
    },
    { status: 201 },
  )
}
