import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ articleId: string; commentId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { articleId, commentId } = await params;
  const comment = await prisma.articleComment.findFirst({
    where: {
      id: commentId,
      articleId,
    },
  });

  if (!comment) {
    return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
  }

  if (comment.authorId !== session.user.id) {
    await prisma.notification.create({
      data: {
        userId: comment.authorId,
        type: 'NEW_REACTION',
        data: {
          articleId,
          commentId,
          reactorId: session.user.id,
        },
      },
    });
  }

  return NextResponse.json({ success: true, articleId, commentId });
}
