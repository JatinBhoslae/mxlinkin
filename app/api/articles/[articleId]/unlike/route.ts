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
  await prisma.articleReaction.deleteMany({
    where: {
      articleId,
      userId: session.user.id,
    },
  });

  return NextResponse.json({ success: true, articleId, isLiked: false });
}
