import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function mapPostActivity(post: {
  id: string;
  content: string;
  createdAt: Date;
  viewCount: number;
  author?: {
    id: string;
    name: string | null;
    image: string | null;
    profile?: {
      experiences?: Array<{
        title: string;
        company: string;
        isCurrent: boolean;
      }>;
    } | null;
  };
  reactions?: Array<{
    id: string;
    userId: string;
    type: string;
  }>;
  _count: { reactions: number; comments: number; shares?: number };
}) {
  return {
    id: post.id,
    type: 'post',
    title: 'Post activity',
    content: post.content,
    targetId: post.id,
    targetType: 'post',
    previewImageUrl: null,
    createdAt: post.createdAt,
    engagementCount: post._count.reactions + post._count.comments,
    impressions: post.viewCount,
    reactions: post._count.reactions,
    comments: post._count.comments,
    postData: {
      id: post.id,
      content: post.content,
      createdAt: post.createdAt,
      author: post.author || null,
      _count: {
        reactions: post._count.reactions,
        comments: post._count.comments,
        shares: post._count.shares || 0,
      },
      reactions: post.reactions || [],
    },
  };
}

function mapCommentActivity(comment: {
  id: string;
  content: string;
  createdAt: Date;
  postId: string;
  post: {
    id: string;
    content: string;
  };
  _count: { reactions: number; replies: number };
}) {
  return {
    id: comment.id,
    type: 'comment',
    title: 'Comment activity',
    content: comment.content,
    targetId: comment.postId,
    targetType: 'post',
    postPreview: comment.post.content ? comment.post.content.substring(0, 80) : 'Post',
    previewImageUrl: null,
    createdAt: comment.createdAt,
    engagementCount: comment._count.reactions + comment._count.replies,
    impressions: 0,
    reactions: comment._count.reactions,
    comments: comment._count.replies,
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');

  if (type === 'comments') {
    const comments = await prisma.comment.findMany({
      where: { authorId: id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        content: true,
        createdAt: true,
        postId: true,
        post: {
          select: {
            id: true,
            content: true,
          },
        },
        _count: { select: { reactions: true, replies: true } },
      },
    });
    return NextResponse.json(comments.map(mapCommentActivity));
  }

  const posts = await prisma.post.findMany({
    where: { authorId: id },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      content: true,
      createdAt: true,
      viewCount: true,
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: {
              experiences: {
                where: { isCurrent: true },
                select: {
                  title: true,
                  company: true,
                  isCurrent: true,
                },
                take: 1,
              },
            },
          },
        },
      },
      reactions: {
        select: {
          id: true,
          userId: true,
          type: true,
        },
      },
      _count: { select: { reactions: true, comments: true, shares: true } },
    },
  });

  return NextResponse.json(posts.map(mapPostActivity));
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const result = await prisma.post.deleteMany({ where: { id, authorId: session.user.id } });

  if (result.count === 0) {
    return NextResponse.json({ error: 'Activity not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
