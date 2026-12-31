import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { getNewsletterSubscriptionCount } from '@/lib/newsletter-subs'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    const [
      connections,
      following,
      followers,
      groups,
      eventsAsOrganizer,
      eventsAsAttendee,
      pages,
      invitations,
      verifications,
    ] = await Promise.all([
      prisma.connection.count({
        where: {
          status: 'ACCEPTED',
          OR: [{ fromUserId: userId }, { toUserId: userId }],
        },
      }),
      prisma.follow.count({ where: { followerId: userId } }),
      prisma.follow.count({ where: { followeeId: userId } }),
      prisma.groupMember.count({ where: { userId, status: 'ACTIVE' } }),
      prisma.event.count({ where: { organizerId: userId } }),
      prisma.eventAttendee.count({ where: { userId } }),
      prisma.companyFollower.count({ where: { userId } }),
      prisma.connection.count({ where: { toUserId: userId, status: 'PENDING' } }),
      prisma.userBadge.count({
        where: {
          badge: { badgeType: 'VERIFICATION' },
          user: {
            OR: [
              { connections: { some: { toUserId: userId, status: 'ACCEPTED' } } },
              { connectionsTo: { some: { fromUserId: userId, status: 'ACCEPTED' } } },
              { id: userId },
            ],
          },
        },
      }),
    ])

    const newsletters = getNewsletterSubscriptionCount(userId)

    return NextResponse.json({
      connections,
      following,
      followers,
      groups,
      events: eventsAsOrganizer + eventsAsAttendee,
      pages,
      newsletters,
      invitations,
      verifications,
    })
  } catch (error) {
    console.error('Network summary error:', error)
    return NextResponse.json({ error: 'Failed to load network summary' }, { status: 500 })
  }
}
