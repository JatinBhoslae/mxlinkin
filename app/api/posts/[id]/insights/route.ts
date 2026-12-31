// Post Insights - Detailed post analytics
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { id: postId } = await params;

  // Verify post ownership
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { authorId: true }
  });

  if (!post) {
    return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 });
  }

  if (post.authorId !== session.user.id) {
    return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
  }

  // Get comprehensive analytics
  const analytics = await prisma.postAnalytics.findFirst({
    where: { postId }
  });

  // Get reaction breakdown
  const reactions = await prisma.reaction.groupBy({
    by: ['type'],
    where: { postId },
    _count: true
  });

  const reactionBreakdown = reactions.reduce((acc, r) => {
    acc[r.type.toLowerCase()] = r._count;
    return acc;
  }, {} as Record<string, number>);

  // Get comments count
  const commentsCount = await prisma.comment.count({
    where: { postId }
  });

  // Get shares count (if you have shares model)
  // const sharesCount = await prisma.share.count({ where: { postId } });

  // Top viewer locations not available without location fields
  const viewerLocations: any[] = [];

  // Get engagement over time (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const dailyEngagement = await prisma.reaction.groupBy({
    by: ['createdAt'],
    where: {
      postId,
      createdAt: {
        gte: thirtyDaysAgo
      }
    },
    _count: true
  });

  return NextResponse.json({
    postId,
    overview: {
      impressions: analytics?.impressions || 0,
      views: analytics?.uniqueViews || 0,
      clicks: analytics?.clickThroughRate || 0,
      reactions: 0,
      comments: commentsCount,
      shares: analytics?.reach || 0,
      engagementRate: analytics?.engagementRate || 0
    },
    reactionBreakdown,
    viewerDemographics: {
      topLocations: viewerLocations.map(vl => ({
        location: vl.viewerLocation,
        count: vl._count
      }))
    },
    engagementTimeline: dailyEngagement.map(e => ({
      date: e.createdAt,
      count: e._count
    }))
  });
}
