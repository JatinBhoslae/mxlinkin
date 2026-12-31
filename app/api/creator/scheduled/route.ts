import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const scheduled = await prisma.scheduledPost.findMany({
    where: { userId: session.user.id },
    orderBy: { scheduledFor: 'asc' },
  });

  return NextResponse.json(
    scheduled.map((post) => ({
      id: post.id,
      content: post.content,
      status: String(post.status).toLowerCase(),
      scheduledFor: post.scheduledFor,
      mediaUrl: null,
      postType: 'post',
      createdAt: post.createdAt,
    }))
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  if (!body?.content || !body?.scheduledFor) {
    return NextResponse.json({ error: 'content and scheduledFor are required' }, { status: 400 });
  }

  const scheduledFor = new Date(body.scheduledFor);
  if (scheduledFor <= new Date()) {
    return NextResponse.json({ error: 'scheduledFor must be in the future' }, { status: 400 });
  }

  const created = await prisma.scheduledPost.create({
    data: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      content: body.content,
      scheduledFor,
      status: 'SCHEDULED',
      visibility: 'PUBLIC',
      media: [],
      hashtags: [],
    },
  });

  return NextResponse.json({
    id: created.id,
    content: created.content,
    status: String(created.status).toLowerCase(),
    scheduledFor: created.scheduledFor,
    createdAt: created.createdAt,
  });
}
