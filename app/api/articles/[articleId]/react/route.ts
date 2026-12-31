// Article Reactions
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { articleId } = await params;
  const { reactionType } = await req.json();

  if (!reactionType) {
    return NextResponse.json(
        { error: 'Reaction type required' },
        { status: 400 });
  }

  // Toggle reaction
  const existing = await prisma.articleReaction.findUnique({
    where: {
      articleId_userId: {
        articleId,
        userId: session.user.id
      }
    }
  });

  if (existing) {
    if (existing.type === reactionType) {
      // Remove reaction
      await prisma.articleReaction.delete({
        where: { id: existing.id }
      });
      return NextResponse.json({ removed: true });
    } else {
      // Update reaction type
      const updated = await prisma.articleReaction.update({
        where: { id: existing.id },
        data: { type: reactionType }
      });
    }
  }

  const reaction = await prisma.articleReaction.create({
    data: {
      id: crypto.randomUUID(),
      articleId,
      userId: session.user.id,
      type: reactionType
    }
  });

  return NextResponse.json(reaction);
}
