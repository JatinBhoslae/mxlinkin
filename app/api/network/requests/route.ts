import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/network/requests?type=incoming|outgoing
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type') || 'incoming'

    if (type === 'incoming') {
      const currentUserId = session.user.id
      const incoming = await prisma.connection.findMany({
        where: { toUserId: currentUserId, status: 'PENDING' },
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
                  experiences: {
                    orderBy: [{ isCurrent: 'desc' }, { startDate: 'desc' }],
                    take: 1,
                    select: {
                      title: true,
                      company: true,
                    },
                  },
                },
              },
              userBadges: {
                where: {
                  badge: { badgeType: 'VERIFICATION' },
                },
                select: { id: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' }
      })

      const inviterIds = incoming.map((item) => item.fromUserId)
      if (inviterIds.length === 0) {
        return NextResponse.json({ requests: incoming })
      }

      const [followsYouRows, myAcceptedConnections, inviterAcceptedConnections] = await Promise.all([
        prisma.follow.findMany({
          where: {
            followeeId: currentUserId,
            followerId: { in: inviterIds }
          },
          select: { followerId: true }
        }),
        prisma.connection.findMany({
          where: {
            status: 'ACCEPTED',
            OR: [{ fromUserId: currentUserId }, { toUserId: currentUserId }]
          },
          select: { fromUserId: true, toUserId: true }
        }),
        prisma.connection.findMany({
          where: {
            status: 'ACCEPTED',
            OR: [{ fromUserId: { in: inviterIds } }, { toUserId: { in: inviterIds } }]
          },
          select: { fromUserId: true, toUserId: true }
        })
      ])

      const followsYouSet = new Set(followsYouRows.map((row) => row.followerId))

      const myConnectionSet = new Set<string>()
      for (const connection of myAcceptedConnections) {
        if (connection.fromUserId === currentUserId) {
          myConnectionSet.add(connection.toUserId)
        } else {
          myConnectionSet.add(connection.fromUserId)
        }
      }

      const inviterConnectionMap = new Map<string, Set<string>>()
      for (const inviterId of inviterIds) {
        inviterConnectionMap.set(inviterId, new Set<string>())
      }

      for (const connection of inviterAcceptedConnections) {
        const fromSet = inviterConnectionMap.get(connection.fromUserId)
        if (fromSet) {
          fromSet.add(connection.toUserId)
        }

        const toSet = inviterConnectionMap.get(connection.toUserId)
        if (toSet) {
          toSet.add(connection.fromUserId)
        }
      }

      const requests = incoming.map((item) => {
        const inviterConnections = inviterConnectionMap.get(item.fromUserId) ?? new Set<string>()
        let mutualConnectionsCount = 0

        for (const connectionUserId of inviterConnections) {
          if (connectionUserId === currentUserId || connectionUserId === item.fromUserId) continue
          if (myConnectionSet.has(connectionUserId)) {
            mutualConnectionsCount += 1
          }
        }

        return {
          ...item,
          metadata: {
            followsYou: followsYouSet.has(item.fromUserId),
            mutualConnectionsCount,
          }
        }
      })

      return NextResponse.json({ requests })
    }

    if (type === 'outgoing') {
      const outgoing = await prisma.connection.findMany({
        where: { fromUserId: session.user.id, status: 'PENDING' },
        include: {
          toUser: { select: { id: true, name: true, image: true, email: true } }
        },
        orderBy: { createdAt: 'desc' }
      })
      return NextResponse.json({ requests: outgoing })
    }

    return NextResponse.json(
        { error: 'Invalid type' },
        { status: 400 })
  } catch (error) {
    console.error('List requests error:', error)
    return NextResponse.json(
        { error: 'Failed to list connection requests' },
        { status: 500 })
  }
}
