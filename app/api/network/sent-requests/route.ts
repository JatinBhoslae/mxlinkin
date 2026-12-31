/**
 * GET /api/network/sent-requests
 * Returns connection requests sent by the current user that are still PENDING.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const skip = (page - 1) * limit

    const [sentRequests, total] = await Promise.all([
      prisma.connection.findMany({
        where: {
          fromUserId: session.user.id,
          status: 'PENDING',
        },
        include: {
          toUser: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true,
              profile: {
                select: {
                  headline: true,
                  location: true,
                  company: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.connection.count({
        where: {
          fromUserId: session.user.id,
          status: 'PENDING',
        },
      }),
    ])

    return NextResponse.json({
      requests: sentRequests,
      total,
      page,
      limit,
      hasMore: skip + sentRequests.length < total,
    })
  } catch (error) {
    console.error('Get sent requests error:', error)
    return NextResponse.json({ error: 'Failed to get sent requests' }, { status: 500 })
  }
}

// DELETE /api/network/sent-requests?connectionId=... — withdraw a pending request
export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const connectionId = searchParams.get('connectionId')

    if (!connectionId) {
      return NextResponse.json({ error: 'connectionId is required' }, { status: 400 })
    }

    const connection = await prisma.connection.findFirst({
      where: {
        id: connectionId,
        fromUserId: session.user.id,
        status: 'PENDING',
      },
    })

    if (!connection) {
      return NextResponse.json({ error: 'Pending request not found' }, { status: 404 })
    }

    await prisma.connection.delete({ where: { id: connectionId } })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Withdraw request error:', error)
    return NextResponse.json({ error: 'Failed to withdraw request' }, { status: 500 })
  }
}
