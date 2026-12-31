import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { postId } = await params;

  const scheduled = await prisma.scheduledPost.findFirst({
    where: { id: postId, userId: session.user.id },
  });

  if (!scheduled) {
    return NextResponse.json({ error: 'Scheduled post not found' }, { status: 404 });
  }

  const post = await prisma.post.create({
    data: {
      id: crypto.randomUUID(),
      authorId: session.user.id,
      content: scheduled.content,
      visibility: scheduled.visibility,
    },
  });

  await prisma.scheduledPost.update({
    where: { id: scheduled.id },
    data: {
      status: 'PUBLISHED',
      publishedAt: new Date(),
      publishedPostId: post.id,
    },
  });

  return NextResponse.json({ success: true, post });
}
