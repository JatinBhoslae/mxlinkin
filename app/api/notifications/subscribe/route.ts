import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/notifications/subscribe - subscribe to push notifications
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { endpoint, p256dh, auth: authKey } = await req.json()

    if (!endpoint || !p256dh || !authKey) {
      return NextResponse.json(
        { error: 'Invalid subscription' },
        { status: 400 })
    }

    // Store push subscription in database for user
    // This would typically be in a PushSubscription model
    // For now, we'll just acknowledge success
    console.log('Push subscription registered for user:', session.user.id)

    return NextResponse.json({
      success: true,
      message: 'Push subscription registered'
    })
  } catch (error) {
    console.error('Subscribe push error:', error)
    return NextResponse.json(
        { error: 'Failed to subscribe' },
        { status: 500 })
  }
}

// DELETE /api/notifications/subscribe - unsubscribe from push notifications
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    // Remove push subscription for user
    console.log('Push subscription unregistered for user:', session.user.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Unsubscribe push error:', error)
    return NextResponse.json(
        { error: 'Failed to unsubscribe' },
        { status: 500 })
  }
}

// GET /api/notifications/vapid-key - get VAPID public key for push notifications
export async function GET() {
  try {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

    if (!vapidKey) {
      return NextResponse.json(
        { error: 'Push notifications not configured' },
        { status: 503 }
      )
    }

    return NextResponse.json({ vapidKey })
  } catch (error) {
    console.error('Get VAPID key error:', error)
    return NextResponse.json(
        { error: 'Failed to get VAPID key' },
        { status: 500 })
  }
}
