// Get All Followed Hashtags
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const follows = await prisma.hashtagFollow.findMany({
    where: { userId: session.user.id },
    include: {
      hashtag: {
        select: {
          id: true,
          name: true,
          usageCount: true,
          _count: { select: { follows: true } }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  const hashtagIds = follows.map((follow) => follow.hashtag.id)
  const posts = await prisma.post.findMany({
    where: {
      hashtags: { some: { id: { in: hashtagIds } } }
    },
    select: {
      id: true,
      createdAt: true,
      hashtags: { select: { id: true, name: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 200
  })

  const postBuckets = new Map<string, { count: number; lastPostAt?: string }>()
  for (const post of posts) {
    for (const tag of post.hashtags) {
      const entry = postBuckets.get(tag.id) || { count: 0 }
      entry.count += 1
      if (!entry.lastPostAt) {
        entry.lastPostAt = post.createdAt.toISOString()
      }
      postBuckets.set(tag.id, entry)
    }
  }

  const response = follows.map((follow) => {
    const metrics = postBuckets.get(follow.hashtag.id)
    return {
      id: follow.hashtag.id,
      name: follow.hashtag.name,
      postCount: follow.hashtag.usageCount,
      followerCount: follow.hashtag._count?.follows ?? 0,
      recentPostsCount: metrics?.count ?? 0,
      lastPostAt: metrics?.lastPostAt ?? null,
      trendScore: Math.min(100, Math.round(follow.hashtag.usageCount / 10))
    }
  })

  return NextResponse.json({ hashtags: response })
}
