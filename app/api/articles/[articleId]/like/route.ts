import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { articleId } = await params;
  const article = await prisma.article.findUnique({ where: { id: articleId } });
  if (!article) {
    return NextResponse.json({ error: 'Article not found' }, { status: 404 });
  }

  const reaction = await prisma.articleReaction.upsert({
    where: {
      articleId_userId: {
        articleId,
        userId: session.user.id,
      },
    },
    update: { type: 'LIKE' },
    create: {
      articleId,
      userId: session.user.id,
      type: 'LIKE',
    },
  });

  return NextResponse.json({ success: true, reaction });
}
