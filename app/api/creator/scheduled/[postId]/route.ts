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
  const post = await prisma.scheduledPost.findFirst({
    where: { id: postId, userId: session.user.id },
  });

  if (!post) {
    return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
  }

  return NextResponse.json({
    id: post.id,
    content: post.content,
    status: String(post.status).toLowerCase(),
    scheduledFor: post.scheduledFor,
    createdAt: post.createdAt,
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { postId } = await params;
  const body = await req.json().catch(() => ({}));

  const updateData: { content?: string; scheduledFor?: Date } = {};
  if (typeof body?.content === 'string') {
    updateData.content = body.content;
  }
  if (body?.scheduledFor) {
    const scheduledFor = new Date(body.scheduledFor);
    if (scheduledFor <= new Date()) {
      return NextResponse.json({ error: 'scheduledFor must be in the future' }, { status: 400 });
    }
    updateData.scheduledFor = scheduledFor;
  }

  const updated = await prisma.scheduledPost.updateMany({
    where: { id: postId, userId: session.user.id },
    data: updateData,
  });

  if (updated.count === 0) {
    return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { postId } = await params;
  await prisma.scheduledPost.deleteMany({ where: { id: postId, userId: session.user.id } });
  return NextResponse.json({ success: true });
}
