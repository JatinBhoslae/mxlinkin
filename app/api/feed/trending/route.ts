// Trending Topics/Hashtags
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50);

  // Get trending topics from cache
  const trending = await prisma.trendingTopic.findMany({
    orderBy: { viralityScore: 'desc' },

    take: limit
  });

  return NextResponse.json(trending);
}

// Update trending topics (admin/cron)
export async function POST(req: NextRequest) {
  try {
    const now = Date.now();
    const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000);
    const twelveHoursAgo = new Date(now - 12 * 60 * 60 * 1000);

    // Fetch posts from last 24h with engagement counts
    const recentPosts = await prisma.post.findMany({
      where: { createdAt: { gte: oneDayAgo } },
      select: {
        content: true,
        createdAt: true,
        _count: {
          select: {
            reactions: true,
            comments: true,
            shares: true
          }
        }
      }
    });

    // Separate into two 12-hour windows for momentum calculation
    const hashtagStats = new Map<string, {
      count: number;
      engagement: number;
      recentEngagement: number;  // last 12h
      olderEngagement: number;   // 12-24h ago
    }>();

    for (const post of recentPosts) {
      const hashtags = extractHashtags(post.content);
      const engagement =
        post._count.reactions + post._count.comments * 2 + post._count.shares * 3;
      const isRecent = post.createdAt >= twelveHoursAgo;

      for (const hashtag of hashtags) {
        const current = hashtagStats.get(hashtag) ?? { count: 0, engagement: 0, recentEngagement: 0, olderEngagement: 0 };
        hashtagStats.set(hashtag, {
          count: current.count + 1,
          engagement: current.engagement + engagement,
          recentEngagement: current.recentEngagement + (isRecent ? engagement : 0),
          olderEngagement: current.olderEngagement + (!isRecent ? engagement : 0),
        });
      }
    }

    // Calculate scores and rank
    const trendingHashtags = Array.from(hashtagStats.entries())
      .map(([hashtag, stats]) => {
        const engagementScore = stats.engagement + stats.count * 5;

        // Momentum: how much faster it's growing vs the prior window
        // Range roughly [-1, 1]; positive = accelerating
        const momentum = stats.olderEngagement > 0
          ? Math.max(-1, Math.min(1, (stats.recentEngagement - stats.olderEngagement) / (stats.olderEngagement + 1)))
          : stats.recentEngagement > 0 ? 1 : 0;

        // Sentiment proxy: high engagement-per-post signals positive/resonant content
        // Normalise to [0, 1]: engagement/post > 20 → ~1.0, 0 → 0.5 (neutral baseline)
        const avgEngagement = stats.count > 0 ? stats.engagement / stats.count : 0;
        const sentimentScore = Math.min(1, 0.5 + (avgEngagement / 40));

        return { hashtag, postCount: stats.count, engagementScore, momentum, sentimentScore };
      })
      .filter((h) => h.postCount >= 3)
      .sort((a, b) => b.engagementScore - a.engagementScore)
      .slice(0, 50);

    // Clear old trending topics
    await prisma.trendingTopic.deleteMany({});

    // Insert new trending topics
    for (const topic of trendingHashtags) {
      await prisma.trendingTopic.create({
        data: {
          topic: topic.hashtag,
          category: 'Hashtag',
          viralityScore: Math.min(100, (topic.engagementScore / 100) * 100),
          engagementCount: topic.engagementScore,
          postCount: topic.postCount,
          uniqueUsers: topic.postCount, // Approximate
          trendStrength: topic.engagementScore > 1000 ? 'VIRAL' : topic.engagementScore > 500 ? 'STRONG' : 'MODERATE',
          momentum: topic.momentum,
          sentimentScore: topic.sentimentScore,
          relatedHashtags: []
        }
      });
    }

    return NextResponse.json({ success: true, count: trendingHashtags.length });
  } catch (error: any) {
    return NextResponse.json(
        { error: error.message  },
        { status: 500 });
  }
}

function extractHashtags(content: string): string[] {
  const hashtagRegex = /#[\w\u0590-\u05ff]+/gi;
  const matches = content.match(hashtagRegex) || [];
  return matches.map((tag) => tag.toLowerCase());
}
