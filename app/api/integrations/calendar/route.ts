import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { saveCalendarIntegration, getCalendarIntegration, disconnectCalendar } from '@/lib/integrations/calendar'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const provider = searchParams.get('provider') as 'google' | 'outlook'

  if (!provider) {
    return NextResponse.json(
        { error: 'Provider required' },
        { status: 400 })
  }

  try {
    const integration = await getCalendarIntegration(session.user.id, provider)
    return NextResponse.json({ 
      connected: !!integration,
      provider: integration?.provider,
      connectedAt: integration?.createdAt
    })
  } catch (error) {
    console.error('Calendar integration fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch integration' },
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

  try {
    const { provider, accessToken, refreshToken, expiresAt } = await req.json()

    await saveCalendarIntegration(
      session.user.id,
      provider,
      accessToken,
      refreshToken,
      new Date(expiresAt)
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Calendar integration save error:', error)
    return NextResponse.json(
        { error: 'Failed to save integration' },
        { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const provider = searchParams.get('provider') as 'google' | 'outlook'

  if (!provider) {
    return NextResponse.json(
        { error: 'Provider required' },
        { status: 400 })
  }

  try {
    await disconnectCalendar(session.user.id, provider)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Calendar disconnect error:', error)
    return NextResponse.json(
        { error: 'Failed to disconnect' },
        { status: 500 })
  }
}
