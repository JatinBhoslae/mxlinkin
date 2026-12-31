import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { articleId } = await params;
  const reaction = await prisma.articleReaction.findUnique({
    where: {
      articleId_userId: {
        articleId,
        userId: session.user.id,
      },
    },
  });

  return NextResponse.json({ isLiked: !!reaction, reactionType: reaction?.type ?? null });
}
