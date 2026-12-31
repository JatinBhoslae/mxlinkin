/**
 * POST /api/messaging/conversations/[conversationId]/read-all
 * Mark all messages in a conversation as read for the current user.
 */
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const userId = session.user.id as string

  const { conversationId } = await params

  // Verify user is a participant
  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId,
      },
    },
  })

  if (!participant) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
  }

  // Get all unread messages in this conversation (not sent by current user)
  const unreadMessages = await prisma.message.findMany({
    where: {
      conversationId,
      senderId: { not: userId },
    },
    select: { id: true },
  })

  if (unreadMessages.length === 0) {
    return NextResponse.json({ success: true, markedCount: 0 })
  }

  // Upsert read-status records for each message
  const upserts = unreadMessages.map((msg) =>
    prisma.messageReadStatus.upsert({
      where: {
        messageId_userId: {
          messageId: msg.id,
          userId,
        },
      },
      update: { readAt: new Date() },
      create: {
        messageId: msg.id,
        userId,
        readAt: new Date(),
      },
    }),
  )

  await prisma.$transaction(upserts)

  return NextResponse.json({ success: true, markedCount: unreadMessages.length })
}
