import { NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const currentUserId = session.user.id

    // Get current user's connections
    const connections = await prisma.connection.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ fromUserId: currentUserId }, { toUserId: currentUserId }],
      },
      select: {
        fromUserId: true,
        toUserId: true,
      },
    })

    const connectedUserIds = new Set<string>()
    connections.forEach((conn) => {
      connectedUserIds.add(
        conn.fromUserId === currentUserId ? conn.toUserId : conn.fromUserId
      )
    })

    const targetUserIds =
      connectedUserIds.size > 0
        ? Array.from(connectedUserIds)
        : (
            await prisma.user.findMany({
              where: { id: { not: currentUserId } },
              select: { id: true },
              take: 10,
              orderBy: { createdAt: 'desc' },
            })
          ).map((u) => u.id)

    // 1. Fetch recent posts from connections/active users
    const recentPosts = await prisma.post.findMany({
      where: { authorId: { in: targetUserIds } },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: {
              select: {
                headline: true,
                company: true,
              },
            },
            userBadges: {
              where: { badge: { badgeType: 'VERIFICATION' } },
              select: { id: true },
            },
          },
        },
        _count: { select: { reactions: true, comments: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
    })

    // 2. Fetch recent experiences / job changes
    const recentExperiences = await prisma.experience.findMany({
      where: {
        profile: {
          userId: { in: targetUserIds },
        },
      },
      include: {
        profile: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                userBadges: {
                  where: { badge: { badgeType: 'VERIFICATION' } },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
      orderBy: { startDate: 'desc' },
      take: 6,
    })

    // Format into unified catch-up feed
    const activities = []

    for (const exp of recentExperiences) {
      if (!exp.profile?.user) continue
      activities.push({
        id: `exp-${exp.id}`,
        type: 'JOB_CHANGE',
        actor: {
          id: exp.profile.user.id,
          name: exp.profile.user.name || 'Professional Member',
          image: exp.profile.user.image,
          headline: `${exp.title} at ${exp.company}`,
          isVerified: (exp.profile.user.userBadges?.length || 0) > 0,
        },
        title: `${exp.profile.user.name} started a new role`,
        description: `${exp.title} at ${exp.company}`,
        timeAgo: 'Recently',
        date: exp.startDate,
      })
    }

    for (const post of recentPosts) {
      activities.push({
        id: `post-${post.id}`,
        type: 'POST_SHARED',
        actor: {
          id: post.author.id,
          name: post.author.name || 'Professional Member',
          image: post.author.image,
          headline:
            post.author.profile?.headline ||
            post.author.profile?.company ||
            'Community Contributor',
          isVerified: (post.author.userBadges?.length || 0) > 0,
        },
        title: `${post.author.name} shared an update`,
        description: post.content.slice(0, 140) + (post.content.length > 140 ? '...' : ''),
        timeAgo: 'Recently',
        date: post.createdAt,
        stats: {
          reactions: post._count.reactions,
          comments: post._count.comments,
        },
      })
    }

    activities.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )

    return NextResponse.json({ activities })
  } catch (error) {
    console.error('Error fetching network activity:', error)
    return NextResponse.json({ error: 'Failed to fetch network activity', activities: [] }, { status: 500 })
  }
}

