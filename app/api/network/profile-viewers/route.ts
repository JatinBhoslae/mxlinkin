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

    const profile = await prisma.profile.findUnique({
      where: { userId: currentUserId },
      select: { id: true },
    })

    // Fetch actual profile views
    const views = profile
      ? await prisma.profileView.findMany({
          where: {
            profileId: profile.id,
            viewerId: { not: null, notIn: [currentUserId] },
          },
          orderBy: { viewedAt: 'desc' },
          take: 12,
          include: {
            viewer: {
              select: {
                id: true,
                name: true,
                image: true,
                profile: {
                  select: {
                    headline: true,
                    company: true,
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
        })
      : []

    const seenIds = new Set<string>()
    const viewers = []

    for (const v of views) {
      if (!v.viewer || seenIds.has(v.viewer.id)) continue
      seenIds.add(v.viewer.id)
      viewers.push({
        id: v.viewer.id,
        name: v.viewer.name || 'MXLinkin Member',
        image: v.viewer.image,
        headline:
          v.viewer.profile?.experiences?.[0]?.title ||
          v.viewer.profile?.headline ||
          'Professional Member',
        company:
          v.viewer.profile?.experiences?.[0]?.company ||
          v.viewer.profile?.company ||
          null,
        isVerified: (v.viewer.userBadges?.length || 0) > 0,
        viewedAt: v.viewedAt,
      })
    }

    // If viewers are fewer than 6, supplement with active platform members
    if (viewers.length < 6) {
      seenIds.add(currentUserId)
      const supplementalUsers = await prisma.user.findMany({
        where: {
          id: { notIn: Array.from(seenIds) },
        },
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: {
              headline: true,
              company: true,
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
        take: 8 - viewers.length,
        orderBy: { createdAt: 'desc' },
      })

      for (const u of supplementalUsers) {
        viewers.push({
          id: u.id,
          name: u.name || 'MXLinkin Member',
          image: u.image,
          headline:
            u.profile?.experiences?.[0]?.title ||
            u.profile?.headline ||
            'Professional Member',
          company:
            u.profile?.experiences?.[0]?.company ||
            u.profile?.company ||
            null,
          isVerified: (u.userBadges?.length || 0) > 0,
          viewedAt: new Date(),
        })
      }
    }

    return NextResponse.json({ viewers })
  } catch (error) {
    console.error('Error fetching profile viewers:', error)
    return NextResponse.json({ error: 'Failed to fetch viewers', viewers: [] }, { status: 500 })
  }
}

