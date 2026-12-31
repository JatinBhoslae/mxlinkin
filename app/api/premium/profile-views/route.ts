// Who Viewed My Profile - Premium feature
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { getUserPremiumTier } from '@/lib/premium-middleware';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const tier = await getUserPremiumTier();

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    select: { id: true }
  });

  if (!profile) {
    return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const days = parseInt(searchParams.get('days') || '90');
  const limit = parseInt(searchParams.get('limit') || '100');

  const since = new Date();
  since.setDate(since.getDate() - days);

  // Premium users get full details, free users get limited info
  const isPremium = tier !== 'FREE';

  if (!isPremium) {
    // Free users: only count, no viewer details
    const count = await prisma.profileView.count({
      where: {
        profileId: profile.id,
        viewedAt: { gte: since }
      }
    });

    return NextResponse.json({
      count,
      isPremium: false,
      message: 'Upgrade to Premium to see who viewed your profile'
    });
  }

  // Premium users: full viewer details
  const views = await prisma.profileView.findMany({
    where: {
      profileId: profile.id,
      viewedAt: { gte: since }
    },
    include: {
      viewer: {
        select: {
          id: true,
          name: true,
          profile: {
            select: {
              headline: true,
              photoUrl: true,
              location: true
            }
          }
        }
      }
    },
    orderBy: { viewedAt: 'desc' },
    take: limit
  });

  // Group by date
  const viewsByDate: Record<string, number> = {};
  views.forEach((view) => {
    const dateKey = view.viewedAt.toISOString().split('T')[0];
    viewsByDate[dateKey] = (viewsByDate[dateKey] || 0) + 1;
  });

  return NextResponse.json({
    total: views.length,
    isPremium: true,
    views: views.map((v) => ({
      id: v.id,
      viewedAt: v.viewedAt,
      source: v.source,
      viewer: v.viewer
        ? {
            id: v.viewer.id,
            name: v.viewer.name,
            headline: v.viewer.profile?.headline,
            photoUrl: v.viewer.profile?.photoUrl,
            location: v.viewer.profile?.location
          }
        : null
    })),
    viewsByDate
  });
}
