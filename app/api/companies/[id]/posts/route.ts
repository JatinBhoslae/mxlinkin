import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();

  const posts = await prisma.companyPost.findMany({
    where: { companyId: id },
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: {
          reactions: { where: { type: 'LIKE' } },
          comments: true,
        },
      },
      ...(session?.user?.id
        ? {
            reactions: {
              where: { userId: session.user.id },
              select: { type: true },
            },
          }
        : {}),
    },
  });

  return NextResponse.json(
    posts.map((post) => ({
      id: post.id,
      companyId: post.companyId,
      content: post.content,
      imageUrl: post.mediaUrl,
      likesCount: post._count.reactions,
      commentsCount: post._count.comments,
      isLiked: post.reactions?.some((reaction) => reaction.type === 'LIKE') ?? false,
      createdAt: post.createdAt,
    }))
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  const admin = await prisma.companyAdmin.findFirst({
    where: { companyId: id, userId: session.user.id },
  });

  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  if (!body?.content || typeof body.content !== 'string') {
    return NextResponse.json({ error: 'content is required' }, { status: 400 });
  }

  const created = await prisma.companyPost.create({
    data: {
      id: crypto.randomUUID(),
      companyId: id,
      authorId: session.user.id,
      content: body.content,
      mediaUrl: typeof body.imageUrl === 'string' ? body.imageUrl : null,
      visibility: 'PUBLIC',
    },
  });

  return NextResponse.json(
    {
      id: created.id,
      companyId: created.companyId,
      content: created.content,
      imageUrl: created.mediaUrl,
      likesCount: 0,
      commentsCount: 0,
      createdAt: created.createdAt,
    },
    { status: 201 }
  );
}
