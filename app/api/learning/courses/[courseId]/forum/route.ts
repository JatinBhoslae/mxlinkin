// Course Forum Posts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { courseId } = await params;
  const body = await req.json();

  if (!body.title || !body.content) {
    return NextResponse.json({ error: 'Title and content required' }, { status: 400 });
  }

  const discussion = await prisma.courseDiscussion.create({
    data: {
      courseId,
      userId: session.user.id,
      title: body.title,
      content: body.content,
      isPinned: false,
    },
    include: {
      user: { select: { id: true, name: true, image: true } },
      replies: true,
    },
  });

  return NextResponse.json({ success: true, data: discussion }, { status: 201 });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const { courseId } = await params;
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const skip = (page - 1) * limit;

  const [discussions, total] = await Promise.all([
    prisma.courseDiscussion.findMany({
      where: { courseId },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
      include: {
        user: { select: { id: true, name: true, image: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          take: 3,
          include: { user: { select: { id: true, name: true, image: true } } },
        },
        _count: { select: { replies: true, votes: true } },
      },
    }),
    prisma.courseDiscussion.count({ where: { courseId } }),
  ]);

  return NextResponse.json({
    success: true,
    data: discussions,
    pagination: { total, page, limit, hasMore: skip + limit < total },
  });
}
