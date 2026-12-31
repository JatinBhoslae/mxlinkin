import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/network/connections - list accepted connections for the current user
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limitParam = parseInt(searchParams.get('limit') || '50', 10)
    const limit = Math.min(Math.max(limitParam, 1), 100)
    const skip = (page - 1) * limit

    const [connections, total] = await Promise.all([
      prisma.connection.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [
            { fromUserId: session.user.id },
            { toUserId: session.user.id }
          ]
        },

        include: {
          fromUser: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true,
              profile: {
                select: {
                  headline: true,
                  company: true,
                  location: true,
                  openToWork: true,
                  experiences: {
                    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
                    take: 1,
                    select: { title: true, company: true },
                  },
                },
              },
              userBadges: {
                where: { badge: { badgeType: 'VERIFICATION' } },
                select: { id: true },
              },
            },
          },
          toUser: {
            select: {
              id: true,
              name: true,
              image: true,
              email: true,
              profile: {
                select: {
                  headline: true,
                  company: true,
                  location: true,
                  openToWork: true,
                  experiences: {
                    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
                    take: 1,
                    select: { title: true, company: true },
                  },
                },
              },
              userBadges: {
                where: { badge: { badgeType: 'VERIFICATION' } },
                select: { id: true },
              },
            },
          },
        },
        orderBy: { acceptedAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.connection.count({
        where: {
          status: 'ACCEPTED',
          OR: [
            { fromUserId: session.user.id }, { toUserId: session.user.id }
          ]
        }
      }),
    ])

    return NextResponse.json({
      connections,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    })
  } catch (error) {
    console.error('List connections error:', error)
    return NextResponse.json(
        { error: 'Failed to list connections' },
        { status: 500 })
  }
}

// DELETE /api/network/connections - remove a connection
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    let connectionId = searchParams.get('id')
    if (!connectionId) {
      try {
        const body = await req.json()
        connectionId = body.connectionId || body.id
      } catch {
        // Body was empty or invalid JSON
      }
    }

    if (!connectionId) {
      return NextResponse.json({ error: 'Connection ID is required' }, { status: 400 })
    }

    const connection = await prisma.connection.findFirst({
      where: {
        id: connectionId,
        OR: [
          { fromUserId: session.user.id },
          { toUserId: session.user.id }
        ]
      }
    })

    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    await prisma.connection.delete({
      where: { id: connectionId }
    })

    return NextResponse.json({ success: true, message: 'Connection removed' })
  } catch (error) {
    console.error('Delete connection error:', error)
    return NextResponse.json({ error: 'Failed to delete connection' }, { status: 500 })
  }
}
