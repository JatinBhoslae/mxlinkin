// People You May Know API
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(req.url)
    const limit = Math.min(parseInt(searchParams.get('limit') || '12', 10), 50)
    const currentUserId = session.user.id

    // Get current user's connections (both directions, pending or accepted)
    const myConnections = await prisma.connection.findMany({
      where: {
        OR: [
          { fromUserId: currentUserId },
          { toUserId: currentUserId }
        ]
      },
      select: {
        fromUserId: true,
        toUserId: true,
        status: true,
      }
    })

    // Extract all connected/pending user IDs to avoid re-suggesting
    const connectedUserIds = new Set<string>()
    connectedUserIds.add(currentUserId) // Don't suggest self

    const acceptedConnectedIds = new Set<string>()

    myConnections.forEach(conn => {
      const otherId = conn.fromUserId === currentUserId ? conn.toUserId : conn.fromUserId
      connectedUserIds.add(otherId)
      if (conn.status === 'ACCEPTED') {
        acceptedConnectedIds.add(otherId)
      }
    })

    const userSelect = {
      id: true,
      name: true,
      email: true,
      image: true,
      profile: {
        select: {
          headline: true,
          company: true,
          experiences: {
            orderBy: [{ isCurrent: 'desc' as const }, { startDate: 'desc' as const }],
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
          badge: { badgeType: 'VERIFICATION' as const },
        },
        select: { id: true },
      },
    }

    // Get users with mutual connections
    const mutualConnectionUsers = acceptedConnectedIds.size > 0
      ? await prisma.connection.findMany({
          where: {
            status: 'ACCEPTED',
            OR: [
              { fromUserId: { in: Array.from(acceptedConnectedIds) } },
              { toUserId: { in: Array.from(acceptedConnectedIds) } }
            ]
          },
          include: {
            fromUser: { select: userSelect },
            toUser: { select: userSelect }
          }
        })
      : []

    // Extract suggested users and count mutual connections
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const suggestedMap = new Map<string, { user: any; mutualCount: number }>()

    mutualConnectionUsers.forEach(conn => {
      const otherUser = conn.fromUserId === currentUserId ? conn.toUser : 
                        conn.toUserId === currentUserId ? conn.fromUser :
                        acceptedConnectedIds.has(conn.fromUserId) ? conn.toUser : conn.fromUser

      if (otherUser && !connectedUserIds.has(otherUser.id)) {
        const existing = suggestedMap.get(otherUser.id)
        suggestedMap.set(otherUser.id, {
          user: otherUser,
          mutualCount: (existing?.mutualCount || 0) + 1
        })
      }
    })

    // Sort by mutual connection count
    const suggestions = Array.from(suggestedMap.values())
      .sort((a, b) => b.mutualCount - a.mutualCount)
      .slice(0, limit)
      .map(item => ({
        id: item.user.id,
        name: item.user.name || 'MXLinkin Member',
        email: item.user.email,
        image: item.user.image,
        headline: item.user.profile?.experiences?.[0]?.title || item.user.profile?.headline || 'Professional Member',
        company: item.user.profile?.experiences?.[0]?.company || item.user.profile?.company || null,
        isVerified: (item.user.userBadges?.length || 0) > 0,
        mutualConnections: item.mutualCount
      }))

    // If more recommendations are needed to reach limit, fetch other active professionals
    const needed = limit - suggestions.length
    if (needed > 0) {
      const existingIds = new Set([...Array.from(connectedUserIds), ...suggestions.map(s => s.id)])
      const moreUsers = await prisma.user.findMany({
        where: {
          id: { notIn: Array.from(existingIds) }
        },
        select: userSelect,
        take: needed,
        orderBy: { createdAt: 'desc' }
      })

      for (const u of moreUsers) {
        suggestions.push({
          id: u.id,
          name: u.name || 'MXLinkin Member',
          email: u.email,
          image: u.image,
          headline: u.profile?.experiences?.[0]?.title || u.profile?.headline || 'Professional Member',
          company: u.profile?.experiences?.[0]?.company || u.profile?.company || null,
          isVerified: (u.userBadges?.length || 0) > 0,
          mutualConnections: 0,
        })
      }
    }

    return NextResponse.json({ suggestions })
  } catch (error) {
    console.error('Get suggestions error:', error)
    return NextResponse.json(
      { error: 'Failed to get suggestions' },
      { status: 500 }
    )
  }
}

// Refresh recommendations
export async function POST() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  return NextResponse.json(
    { success: true, message: 'Suggestions generated in real-time' },
    { status: 200 }
  )
}
