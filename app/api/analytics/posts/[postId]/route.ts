import { auth } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/analytics/posts/[postId] - get analytics for a specific post
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 });
    }

    const { postId } = await params;

    // Verify user owns the post
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: { select: { id: true } },
        reactions: {
          select: {
            type: true,
            userId: true,
            createdAt: true
          }
        },
        comments: {
          select: {
            id: true,
            authorId: true,
            createdAt: true
          }
        },
        shares: {
          select: {
            id: true,
            userId: true,
            createdAt: true
          }
        }
      }
    });

    if (!post) {
      return NextResponse.json(
        { error: "Post not found" },
        { status: 404 }
      );
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json(
        { error: "Not authorized to view analytics for this post" },
        { status: 403 }
      );
    }

    // Calculate analytics
    const totalReactions = post.reactions.length;
    const totalComments = post.comments.length;
    const totalShares = post.shares.length;
    const totalEngagements = totalReactions + totalComments + totalShares;

    const uniqueEngagers = new Set([
      ...post.reactions.map((r) => r.userId),
      ...post.comments.map((c) => c.authorId),
      ...post.shares.map((s) => s.userId),
    ]);

    // Group reactions by type
    const reactionsByType = post.reactions.reduce(
      (acc, reaction) => {
        acc[reaction.type] = (acc[reaction.type] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    // Group engagements by date
    const engagementsByDate: Record<string, number> = {};
    const allEngagements = [
      ...post.reactions.map((r) => r.createdAt),
      ...post.comments.map((c) => c.createdAt),
      ...post.shares.map((s) => s.createdAt),
    ];

    allEngagements.forEach((date) => {
      const dateKey = date.toISOString().split("T")[0];
      engagementsByDate[dateKey] = (engagementsByDate[dateKey] || 0) + 1;
    });

    // Get or create analytics record
    let analytics = await prisma.postAnalytics.findUnique({
      where: { postId }
    });

    const impressions = post.viewCount || totalEngagements * 2; // Estimate if not tracked
    const reach = uniqueEngagers.size;
    const engagementRate =
      impressions > 0 ? (totalEngagements / impressions) * 100 : 0;

    if (!analytics) {
      analytics = await prisma.postAnalytics.create({
        data: {
          postId,
          impressions,
          uniqueViews: post.viewCount,
          engagementRate,
          reach
        }
      });
    } else {
      // Update analytics
      analytics = await prisma.postAnalytics.update({
        where: { postId },
        data: {
          impressions,
          engagementRate,
          reach,
          lastCalculated: new Date()
        }
      });
    }

    return NextResponse.json({
      postId: post.id,
      createdAt: post.createdAt,
      totalEngagements,
      totalReactions,
      totalComments,
      totalShares,
      uniqueEngagers: uniqueEngagers.size,
      impressions: analytics.impressions,
      reach: analytics.reach,
      engagementRate: analytics.engagementRate,
      reactionsByType,
      engagementsByDate
    });
  } catch (error) {
    console.error("Error fetching post analytics:", error);
    return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
  }
}
