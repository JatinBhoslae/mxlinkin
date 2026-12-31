// Group Analytics
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { groupId } = await params;

  // Check if user is admin
  const membership = await prisma.groupMember.findFirst({
    where: {
      groupId,
      userId: session.user.id,
      role: { in: ['ADMIN', 'OWNER'] }
    }
  });

  if (!membership) {
    return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 });
  }

  // Member growth over time
  const membersByMonth = await prisma.$queryRaw<Array<{ month: string; count: number }>>`
    SELECT 
      DATE_TRUNC('month', "joinedAt") as month,
      COUNT(*)::int as count
    FROM "GroupMembership"
    WHERE "groupId" = ${groupId}
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12
  `;

  // Top contributors
  const topContributors = await prisma.post.groupBy({
    by: ['authorId'],
    where: {
      groupId,
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    },
    _count: true,
    orderBy: {
      _count: {
        authorId: 'desc'
      }
    },

    take: 10
  });

  // Get contributor details
  const contributorIds = topContributors.map(c => c.authorId);
  const contributors = await prisma.user.findMany({
    where: { id: { in: contributorIds } },
    select: {
      id: true,
      profile: {
        select: {
          photoUrl: true,
          headline: true
        }
      }
    }
  });

  const contributorsWithCounts = topContributors.map(tc => ({
    ...contributors.find(c => c.id === tc.authorId),
    postCount: tc._count
  }));

  // Engagement metrics
  const posts = await prisma.post.findMany({
    where: {
      groupId,
      createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    },
    select: {
      id: true,
      _count: {
        select: {
          reactions: true,
          comments: true
        }
      }
    }
  });

  const totalPosts = posts.length;
  const totalReactions = posts.reduce((sum, p) => sum + p._count.reactions, 0);
  const totalComments = posts.reduce((sum, p) => sum + p._count.comments, 0);
  const avgEngagement = totalPosts > 0 ? (totalReactions + totalComments) / totalPosts : 0;

  // Member demographics
  const memberCount = await prisma.groupMember.count({
    where: { groupId }
  });

  return NextResponse.json({
    memberGrowth: membersByMonth,
    topContributors: contributorsWithCounts,
    engagement: {
      totalPosts,
      totalReactions,
      totalComments,
      avgEngagementPerPost: Math.round(avgEngagement * 10) / 10,
      memberCount
    }
  });
}
