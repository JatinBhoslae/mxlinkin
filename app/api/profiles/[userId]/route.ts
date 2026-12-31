import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/profiles/[userId] - view any user's profile (public)
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const { userId } = await params
    const session = await auth()

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        image: true,
        profile: {
          select: {
            headline: true,
            bio: true,
            location: true,
            photoUrl: true,
            bannerKey: true,
            skills: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 })
    }

    let connectionStatus: 'connected' | 'pending' | 'none' = 'none'
    let mutualCount = 0

    if (session?.user?.id && session.user.id !== userId) {
      // Check connection status
      const connection = await prisma.connection.findFirst({
        where: {
          OR: [
            { fromUserId: session.user.id, toUserId: userId },
            { fromUserId: userId, toUserId: session.user.id }
          ]
        }
      });

      if (connection?.status === 'ACCEPTED') {
        connectionStatus = 'connected'
      } else if (connection?.status === 'PENDING') {
        connectionStatus = 'pending'
      }

      // Count mutual connections
      const myConnections = await prisma.connection.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [
            { fromUserId: session.user.id },
            { toUserId: session.user.id }
          ]
        },
        select: { fromUserId: true, toUserId: true }
      });

      const myIds = new Set<string>()
      for (const c of myConnections) {
        if (c.fromUserId === session.user.id) myIds.add(c.toUserId)
        if (c.toUserId === session.user.id) myIds.add(c.fromUserId)
      }

      const theirConnections = await prisma.connection.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [
            { fromUserId: userId },
            { toUserId: userId }
          ]
        },
        select: { fromUserId: true, toUserId: true }
      })

      for (const c of theirConnections) {
        const other = c.fromUserId === userId ? c.toUserId : c.fromUserId
        if (myIds.has(other)) mutualCount++
      }
    }

    // Get recommendations (if viewing another user and connected)
    // Note: Recommendations would come from a separate model; using empty array for now
    // if (connectionStatus === 'connected') { /* fetch recommendations */ }

    return NextResponse.json({
      ...user,
      profile: user.profile
        ? { ...user.profile, photoUrl: user.image || user.profile.photoUrl }
        : user.profile,
      mutualConnections: mutualCount,
      connectionStatus,
      recommendations: []
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('Profile fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch profile' },
        { status: 500 })
  }
}
