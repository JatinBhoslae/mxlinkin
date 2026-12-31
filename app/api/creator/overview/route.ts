import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { getFollowStats } from '@/lib/follow-service';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [stats, posts, profileViews, articleViews] = await Promise.all([
    getFollowStats(session.user.id),
    prisma.post.findMany({
      where: { authorId: session.user.id },
      select: {
        viewCount: true,
        createdAt: true,
        _count: { select: { reactions: true, comments: true, shares: true, savedPosts: true } },
      },
    }),
    prisma.profileView.count({ where: { profileId: session.user.id } }).catch(() => 0),
    prisma.article
      .aggregate({ where: { authorId: session.user.id }, _sum: { viewCount: true } })
      .then((r) => r._sum.viewCount ?? 0)
      .catch(() => 0),
  ]);

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const totalImpressions = posts.reduce((sum, post) => sum + post.viewCount, 0);
  const totalEngagements = posts.reduce(
    (sum, post) => sum + post._count.reactions + post._count.comments + post._count.shares,
    0
  );
  const engagementRateBps = totalImpressions > 0 ? Math.round((totalEngagements / totalImpressions) * 10000) : 0;

  return NextResponse.json({
    followers: stats.followersCount,
    totalImpressions,
    totalEngagements,
    engagementRateBps,
    postsThisMonth: posts.filter((post) => post.createdAt >= monthStart).length,
    bestPostingTime: null,
    profileViews,
    searchAppearances: 0,
    articleViews,
    isCreatorMode: false,
  });
}
