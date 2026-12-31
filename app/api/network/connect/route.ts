import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'

// POST /api/network/connect - send a connection request
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { toUserId, note } = body
    if (!toUserId || typeof toUserId !== 'string') {
      return NextResponse.json(
        { error: 'toUserId is required' },
        { status: 400 })
    }
    if (toUserId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot connect to yourself' },
        { status: 400 })
    }

    // Check if an existing connection (in any direction) exists
    const existing = await prisma.connection.findFirst({
      where: {
        OR: [
          { fromUserId: session.user.id, toUserId },
          { fromUserId: toUserId, toUserId: session.user.id }
        ]
      },
      include: {
        fromUser: { select: { id: true, name: true, image: true, email: true } },
        toUser: { select: { id: true, name: true, image: true, email: true } }
      }
    });

    if (existing) {
      if (existing.status === 'PENDING') {
        return NextResponse.json({ message: 'Request already pending', connection: existing }, { status: 200 });
      }
      if (existing.status === 'ACCEPTED') {
        return NextResponse.json({ message: 'Already connected', connection: existing }, { status: 200 });
      }
      // If DECLINED, we can re-send by updating status to PENDING
      const updated = await prisma.connection.update({
        where: { id: existing.id },
        data: { status: 'PENDING', acceptedAt: null, note: note || null },
        include: {
          toUser: { select: { id: true, name: true, image: true, email: true } }
        }
      });
      return NextResponse.json(updated, { status: 201 });
    }

    const created = await prisma.connection.create({
      data: {
        fromUserId: session.user.id,
        toUserId,
        status: 'PENDING',
        note: note || null
      },
      include: {
        fromUser: { select: { id: true, name: true, image: true, email: true } },
        toUser: { select: { id: true, name: true, image: true, email: true } }
      }
    })

    // Create a notification for the recipient
    await prisma.notification.create({
      data: {
        userId: toUserId,
        type: 'CONNECTION_REQUEST',
        data: {
          senderId: session.user.id,
          senderName: session.user.name,
          connectionId: created.id
        }
      }
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error) {
    console.error('Connect request error:', error)
    return NextResponse.json(
        { error: 'Failed to send connection request' },
        { status: 500 }
    )
  }
}

// GET /api/network/connect - get connections and requests
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type') || 'received' // 'received', 'sent', 'accepted'
    const userId = searchParams.get('userId')

    let where: Prisma.ConnectionWhereInput = { toUserId: session.user.id, status: 'PENDING' }

    if (userId) {
      // Check connection status with specific user
      where = {
        OR: [
          { fromUserId: session.user.id, toUserId: userId },
          { fromUserId: userId, toUserId: session.user.id }
        ]
      }
    } else if (type === 'received') {
      where = { toUserId: session.user.id, status: 'PENDING' }
    } else if (type === 'sent') {
      where = { fromUserId: session.user.id, status: 'PENDING' }
    } else if (type === 'accepted') {
      where = {
        OR: [
          { fromUserId: session.user.id, status: 'ACCEPTED' }, { toUserId: session.user.id, status: 'ACCEPTED' }
        ]
      }
    } else {
      // Fallback to received pending requests
      where = { toUserId: session.user.id, status: 'PENDING' }
    }

    const connections = await prisma.connection.findMany({
      where,
      include: {
        fromUser: { select: { id: true, name: true, image: true, email: true } },
        toUser: { select: { id: true, name: true, image: true, email: true } }
      },

      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(connections)
  } catch (error) {
    console.error('Get connections error:', error)
    return NextResponse.json(
        { error: 'Failed to load connections' },
        { status: 500 })
  }
}
