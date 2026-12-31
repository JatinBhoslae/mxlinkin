import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { postId } = await params;

  const post = await prisma.post.findFirst({
    where: { id: postId, authorId: session.user.id },
    select: {
      id: true,
      content: true,
      createdAt: true,
      viewCount: true,
      _count: { select: { reactions: true, comments: true, shares: true, savedPosts: true } },
    },
  });

  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  return NextResponse.json({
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
  });
}
