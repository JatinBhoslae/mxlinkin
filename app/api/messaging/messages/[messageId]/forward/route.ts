// Message Forward
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ messageId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const userId = session.user.id as string;

  const { messageId } = await params;
  const { conversationIds } = await req.json();

  if (!conversationIds || !Array.isArray(conversationIds) || conversationIds.length === 0) {
    return NextResponse.json(
        { error: 'Conversation IDs required' },
        { status: 400 });
  }

  // Get original message
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      conversation: {
        select: {
          participants: true
        }
      }
    }
  });

  if (!message) {
    return NextResponse.json(
        { error: 'Message not found' },
        { status: 404 });
  }

  // Verify user has access to original message
  const isParticipant = message.conversation.participants.some(
    (p: typeof message.conversation.participants[0]) => p.userId === userId
  );

  if (!isParticipant) {
    return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 });
  }

  const forwardedMessages = [];

  for (const conversationId of conversationIds) {
    // Verify user is participant in target conversation
    const targetConversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        participants: true
      }
    });

    if (!targetConversation) continue;

    const isTargetParticipant = targetConversation.participants.some(
      (p: typeof targetConversation.participants[0]) => p.userId === userId
    );

    if (!isTargetParticipant) continue;

    // Create forwarded message
    const forwarded = await prisma.message.create({
      data: {
        id: crypto.randomUUID(),
        conversationId,
        authorId: userId,
        senderId: userId,
        content: message.content
      }
    });

    forwardedMessages.push(forwarded);
  }

  return NextResponse.json({
    success: true,
    forwardedCount: forwardedMessages.length,
    messages: forwardedMessages
  });
}
