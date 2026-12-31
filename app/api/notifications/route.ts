import { NextRequest, NextResponse } from 'next/server'
import { Prisma, NotificationType } from '@prisma/client'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

// Enhanced Notification API with full CRUD operations

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')
    const unreadOnly = searchParams.get('unreadOnly') === 'true'
    const type = searchParams.get('type')

    const where: Prisma.NotificationWhereInput = { userId: session.user.id }
    if (unreadOnly) where.read = false
    if (type) where.type = type as NotificationType

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId: session.user.id, read: false }
      })
    ])

    return NextResponse.json({
      notifications,
      total,
      unreadCount,
      limit,
      offset,
      hasMore: offset + limit < total
    })
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}

// QA remediation (POST): notification status updates and navigation.
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { action, notificationIds, notificationId } = body

    // Mark single notification as read
    if ((action === 'read' || action === 'mark-as-read') && notificationId) {
      const notification = await prisma.notification.update({
        where: { id: notificationId, userId: session.user.id },
        data: { read: true }
      })
      
      return NextResponse.json({
        success: true,
        notification
      })
    }

    // Mark single notification as unread
    if (action === 'unread' && notificationId) {
      const notification = await prisma.notification.update({
        where: { id: notificationId, userId: session.user.id },
        data: { read: false }
      })
      
      return NextResponse.json({
        success: true,
        notification
      })
    }

    // Mark multiple as read
    if ((action === 'read-bulk' || action === 'mark-as-read') && Array.isArray(notificationIds)) {
      await prisma.notification.updateMany({
        where: {
          id: { in: notificationIds },
          userId: session.user.id
        },
        data: { read: true }
      })
      
      return NextResponse.json({ success: true })
    }

    // Mark all as read
    if (action === 'read-all' || (action === 'mark-as-read' && !notificationId && !notificationIds)) {
      await prisma.notification.updateMany({
        where: { userId: session.user.id, read: false },
        data: { read: true }
      })
      
      return NextResponse.json({ success: true })
    }

    // Delete single notification
    if (action === 'delete' && notificationId) {
      await prisma.notification.delete({
        where: { id: notificationId }
      })
      
      return NextResponse.json({ success: true })
    }

    // Delete multiple notifications
    if (action === 'delete-bulk' && Array.isArray(notificationIds)) {
      await prisma.notification.deleteMany({
        where: {
          id: { in: notificationIds },
          userId: session.user.id
        }
      })
      
      return NextResponse.json({ success: true })
    }

    // Clear all notifications
    if (action === 'clear-all') {
      await prisma.notification.deleteMany({
        where: { userId: session.user.id }
      })
      
      return NextResponse.json({ success: true })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Error updating notifications:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
  }
}
