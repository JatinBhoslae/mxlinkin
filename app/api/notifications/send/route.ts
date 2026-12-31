import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { sendNotification, batchNotifications } from '@/lib/notifications'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const payload = await req.json()
    
    const result = await sendNotification({
      userId: payload.userId || session.user.id,
      type: payload.type,
      data: payload.data,
      channels: payload.channels || ['in_app']
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Send notification error:', error)
    return NextResponse.json(
        { error: 'Failed to send notification' },
        { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const frequency = searchParams.get('frequency') as 'daily' | 'weekly'

  if (!frequency) {
    return NextResponse.json(
        { error: 'Frequency required' },
        { status: 400 })
  }

  try {
    const notifications = await batchNotifications(session.user.id, frequency)
    return NextResponse.json(notifications)
  } catch (error) {
    console.error('Batch notifications error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch notifications' },
        { status: 500 })
  }
}
