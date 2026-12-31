// Profile View Details (Who's Viewed Your Profile - Premium)
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

function isActivePremium(tier: string, expiresAt: Date | null) {
  if (tier === 'FREE') return false;
  if (!expiresAt) return true;
  return expiresAt > new Date();
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const profileId = typeof body?.profileId === 'string' ? body.profileId : null;
    const userId = typeof body?.userId === 'string' ? body.userId : null;
    const source = typeof body?.source === 'string' ? body.source : 'direct';

    let targetProfile = null;
    if (profileId) {
      targetProfile = await prisma.profile.findUnique({
        where: { id: profileId },
        select: { id: true, userId: true }
      });
    } else if (userId) {
      targetProfile = await prisma.profile.findUnique({
        where: { userId },
        select: { id: true, userId: true }
      });
    }

    if (!targetProfile) {
      return NextResponse.json(
          { error: 'Profile not found' },
          { status: 404 });
    }

    if (targetProfile.userId === session.user.id) {
      return NextResponse.json({
        success: true,
        skipped: true,
        message: 'Own profile view not logged'
      });
    }

    // QA: honor the authenticated viewer’s private-view preference.
    const preference = await prisma.privacySettings.findUnique({where:{userId:session.user.id},select:{showProfileViewers:true}})
    const created = await prisma.profileView.create({
      data: {
        profileId: targetProfile.id,
        viewerId: preference?.showProfileViewers === false ? null : session.user.id,
        source,
      }
    });

    return NextResponse.json({
      success: true,
      view: {
        id: created.id,
        profileId: created.profileId,
        viewerId: created.viewerId,
        viewedAt: created.viewedAt,
        source: created.source,
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating detailed profile view:', error);
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1);
    const limit = Math.min(
      Math.max(parseInt(searchParams.get('limit') || '20', 10), 1),
      50
    );
    const sinceDays = Math.min(
      Math.max(parseInt(searchParams.get('days') || '90', 10), 1),
      365
    );

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        premiumTier: true,
        premiumExpiresAt: true,
      }
    });

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
          { error: 'Profile not found' },
          { status: 404 });
    }

    const since = new Date();
    since.setDate(since.getDate() - sinceDays);

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);

    const whereBase = {
      profileId: profile.id,
      viewedAt: { gte: since },
    };

    const [
      totalViews,
      viewsThisWeek,
      viewsThisMonth,
      uniqueGroups,
    ] = await Promise.all([
      prisma.profileView.count({ where: whereBase }),
      prisma.profileView.count({
        where: {
          profileId: profile.id,
          viewedAt: { gte: weekAgo },
        }
      }),
      prisma.profileView.count({
        where: {
          profileId: profile.id,
          viewedAt: { gte: monthAgo },
        }
      }),
      prisma.profileView.groupBy({
        by: ['viewerId'],
        where: {
          ...whereBase,
          viewerId: { not: null },
        },
      }),
    ]);

    const uniqueViewers = uniqueGroups.length;
    const premiumEnabled = isActivePremium(
      user?.premiumTier ?? 'FREE',
      user?.premiumExpiresAt ?? null
    );

    if (!premiumEnabled) {
      return NextResponse.json({
        views: [],
        total: totalViews,
        page,
        limit,
        hasMore: false,
        isPremium: false,
        message: 'Upgrade to Premium to see detailed profile viewers',
        totalViews,
        viewsThisWeek,
        viewsThisMonth,
        uniqueViewers,
        topViewers: [],
        recentViewers: [],
      });
    }

    const [rows, topGroups] = await Promise.all([
      prisma.profileView.findMany({
        where: whereBase,
        include: {
          viewer: {
            select: {
              id: true,
              name: true,
              profile: {
                select: {
                  photoUrl: true,
                  headline: true,
                  experiences: {
                    where: { isCurrent: true },
                    select: { company: true },
                    take: 1,
                  }
                }
              }
            }
          }
        },
        orderBy: { viewedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.profileView.groupBy({
        by: ['viewerId'],
        where: {
          ...whereBase,
          viewerId: { not: null },
        },
        _count: { _all: true },
        orderBy: { _count: { viewerId: 'desc' } },
        take: 5,
      }),
    ]);

    const topViewerIds = topGroups
      .map((group) => group.viewerId)
      .filter((viewerId): viewerId is string => viewerId != null);

    const topViewerUsers = topViewerIds.length
      ? await prisma.user.findMany({
          where: { id: { in: topViewerIds } },
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                photoUrl: true,
                headline: true,
                experiences: {
                  where: { isCurrent: true },
                  select: { company: true },
                  take: 1,
                },
              }
            }
          }
        })
      : [];

    const topViewerUserMap = new Map(topViewerUsers.map((userRecord) => [userRecord.id, userRecord]));

    const recentViewers = rows.map((view) => ({
      id: view.id,
      viewerId: view.viewerId,
      profileId: view.profileId,
      viewedAt: view.viewedAt,
      source: view.source,
      viewer: view.viewer
        ? {
            id: view.viewer.id,
            name: view.viewer.name ?? 'MXLinkin Member',
            photoUrl: view.viewer.profile?.photoUrl ?? undefined,
            headline: view.viewer.profile?.headline ?? undefined,
            company: view.viewer.profile?.experiences?.[0]?.company
              ? { name: view.viewer.profile.experiences[0].company }
              : undefined,
          }
        : null
    }));

    const topViewers = topGroups
      .map((group) => {
        const viewerId = group.viewerId;
        if (!viewerId) return null;
        const topUser = topViewerUserMap.get(viewerId);
        if (!topUser) return null;
        return {
          id: `top-${viewerId}`,
          viewerId,
          profileId: profile.id,
          viewedAt: new Date().toISOString(),
          viewer: {
            id: topUser.id,
            name: topUser.name ?? 'MXLinkin Member',
            photoUrl: topUser.profile?.photoUrl ?? undefined,
            headline: topUser.profile?.headline ?? undefined,
            company: topUser.profile?.experiences?.[0]?.company
              ? { name: topUser.profile.experiences[0].company }
              : undefined,
          },
          count: group._count._all,
        };
      })
      .filter((viewer): viewer is NonNullable<typeof viewer> => viewer != null);

    return NextResponse.json({
      views: recentViewers,
      total: totalViews,
      page,
      limit,
      hasMore: page * limit < totalViews,
      isPremium: true,
      totalViews,
      viewsThisWeek,
      viewsThisMonth,
      uniqueViewers,
      topViewers,
      recentViewers,
    });
  } catch (error) {
    console.error('Error loading detailed profile views:', error);
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 });
  }
}