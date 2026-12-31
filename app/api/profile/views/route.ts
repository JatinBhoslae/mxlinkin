// Who Viewed My Profile - list endpoint consumed by /premium/who-viewed (WhoViewedClient)
// GET /api/profile/views?limit=50
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

const PAID_TIERS = ['PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE'];

function isActivePremium(tier: string, expiresAt: Date | null) {
  if (!PAID_TIERS.includes(tier)) return false;
  if (!expiresAt) return true;
  return expiresAt > new Date();
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '50', 10) || 50, 200);

    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    if (!profile) {
      return NextResponse.json({
        totalViews: 0,
        viewsThisMonth: 0,
        viewsThisWeek: 0,
        uniqueViewers: 0,
        topViewers: [],
        recentViewers: [],
        locked: false,
      });
    }

    const now = new Date();
    const monthAgo = new Date(now.getTime() - 30 * 86400000);
    const weekAgo = new Date(now.getTime() - 7 * 86400000);

    const [views, viewsThisMonth, viewsThisWeek] = await Promise.all([
      prisma.profileView.findMany({
        where: { profileId: profile.id, viewerId: { not: null } },
        orderBy: { viewedAt: 'desc' },
        take: limit * 3,
        include: {
          viewer: {
            select: {
              id: true,
              name: true,
              image: true,
              premiumTier: true,
              profile: {
                select: {
                  id: true,
                  headline: true,
                  company: true,
                },
              },
            },
          },
        },
      }),
      prisma.profileView.count({
        where: { profileId: profile.id, viewerId: { not: null }, viewedAt: { gte: monthAgo } },
      }),
      prisma.profileView.count({
        where: { profileId: profile.id, viewerId: { not: null }, viewedAt: { gte: weekAgo } },
      }),
    ]);

    const seen = new Map<string, { viewerId: string; viewedAt: Date; viewer: Record<string, unknown> }>();
    for (const v of views) {
      if (!v.viewerId || !v.viewer) continue;
      if (!seen.has(v.viewerId)) {
        seen.set(v.viewerId, {
          viewerId: v.viewerId,
          viewedAt: v.viewedAt,
          viewer: {
            id: v.viewer.id,
            name: v.viewer.name || 'MXLinkin Member',
            headline: v.viewer.profile?.headline ?? null,
            photoUrl: v.viewer.image ?? null,
            company: v.viewer.profile?.company
              ? { name: v.viewer.profile.company }
              : null,
          },
        });
      }
    }
    const viewers = Array.from(seen.values()).slice(0, limit);

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { premiumTier: true, premiumExpiresAt: true },
    });
    const tierGate = isActivePremium(
      dbUser?.premiumTier || 'FREE',
      dbUser?.premiumExpiresAt ?? null,
    );

    if (!tierGate) {
      return NextResponse.json({
        totalViews: views.length,
        viewsThisMonth,
        viewsThisWeek,
        uniqueViewers: seen.size,
        topViewers: [],
        recentViewers: [],
        locked: true,
      });
    }

    return NextResponse.json({
      totalViews: views.length,
      viewsThisMonth,
      viewsThisWeek,
      uniqueViewers: seen.size,
      topViewers: viewers.slice(0, 5),
      recentViewers: viewers,
      locked: false,
    });
  } catch (error) {
    console.error('Error listing profile views:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
