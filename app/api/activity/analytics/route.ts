import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [posts, comments, reactions, postAnalytics] = await Promise.all([
    prisma.post.aggregate({
      _count: { id: true },
      _sum: { viewCount: true },
      where: { authorId: session.user.id },
    }),
    prisma.comment.count({ where: { authorId: session.user.id } }),
    prisma.reaction.count({ where: { userId: session.user.id } }),
    prisma.postAnalytics.aggregate({
      _sum: { impressions: true },
      where: { post: { authorId: session.user.id } },
    }),
  ]);

  const totalImpressions = Math.max(
    posts._sum.viewCount ?? 0,
    postAnalytics._sum.impressions ?? 0
  );

  return NextResponse.json({
    totalPosts: posts._count.id,
    totalComments: comments,
    totalReactions: reactions,
    totalShares: 0,
    totalImpressions,
    weeklyBreakdown: [],
  });
}
