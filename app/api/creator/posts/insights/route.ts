import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const posts = await prisma.post.findMany({
    where: { authorId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      content: true,
      createdAt: true,
      viewCount: true,
      _count: { select: { reactions: true, comments: true, shares: true, savedPosts: true } },
    },
  });

  return NextResponse.json(
    posts.map((post) => ({
      postId: post.id,
      title: post.content.slice(0, 80) || 'Post',
      impressions: post.viewCount,
      clicks: 0,
      reactions: post._count.reactions,
      comments: post._count.comments,
      shares: post._count.shares,
      saves: post._count.savedPosts,
      engagementRate:
        post.viewCount > 0
          ? Number(((post._count.reactions + post._count.comments + post._count.shares) / post.viewCount).toFixed(4))
          : 0,
      postedAt: post.createdAt,
    }))
  );
}
