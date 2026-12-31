import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

async function assertMessageAccess(messageId: string, userId: string) {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    select: {
      id: true,
      conversation: {
        select: {
          participants: {
            where: { userId },
            select: { id: true },
          },
        },
      },
    },
  });

  if (!message) return { ok: false as const, status: 404, error: 'Message not found' };
  if (!message.conversation.participants.length) {
    return { ok: false as const, status: 403, error: 'Not authorized' };
  }

  return { ok: true as const };
}

async function getReactionSummary(messageId: string, userId: string) {
  const reactions = await prisma.messageReaction.findMany({
    where: { messageId },
    select: { emoji: true, userId: true },
  });

  const grouped = new Map<string, { emoji: string; count: number; reacted: boolean }>();

  for (const reaction of reactions) {
    const current = grouped.get(reaction.emoji);
    if (current) {
      current.count += 1;
      if (reaction.userId === userId) current.reacted = true;
    } else {
      grouped.set(reaction.emoji, {
        emoji: reaction.emoji,
        count: 1,
        reacted: reaction.userId === userId,
      });
    }
  }

  return Array.from(grouped.values()).sort((a, b) => b.count - a.count);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ messageId: string; emoji: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const { messageId, emoji } = await params;
    const normalizedEmoji = decodeURIComponent(emoji).trim();

    if (!normalizedEmoji) {
      return NextResponse.json(
          { error: 'Invalid emoji' },
          { status: 400 });
    }

    const access = await assertMessageAccess(messageId, session.user.id);
    if (!access.ok) {
      return NextResponse.json(
          { error: access.error },
          { status: access.status });
    }

    const existing = await prisma.messageReaction.findUnique({
      where: {
        messageId_userId: {
          messageId,
          userId: session.user.id,
        },
      },
    });

    if (existing && existing.emoji === normalizedEmoji) {
      await prisma.messageReaction.delete({ where: { id: existing.id } });
    }

    const reactions = await getReactionSummary(messageId, session.user.id);
    return NextResponse.json({ success: true, reactions }, { status: 200 });
  } catch (error) {
    console.error('Message reactions DELETE error:', error);
    return NextResponse.json(
        { error: 'Failed to remove reaction' },
        { status: 500 });
  }
}
