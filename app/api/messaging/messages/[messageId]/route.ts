import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// DELETE /api/messaging/messages/[messageId] - delete own message
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ messageId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      )
    }

    const { messageId } = await params

    const message = await prisma.message.findUnique({
      where: { id: messageId },
      select: {
        id: true,
        authorId: true,
        conversationId: true,
        conversation: {
          select: {
            participants: {
              where: { userId: session.user.id },
              select: { id: true },
            },
          },
        },
      },
    })

    if (!message) {
      return NextResponse.json(
        { error: 'Message not found' },
        { status: 404 },
      )
    }

    if (!message.conversation.participants.length) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 },
      )
    }

    if (message.authorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Can only delete your own messages' },
        { status: 403 },
      )
    }

    await prisma.$transaction([
      prisma.message.delete({
        where: { id: messageId },
      }),
      prisma.conversation.update({
        where: { id: message.conversationId },
        data: { updatedAt: new Date() },
      }),
    ])

    return NextResponse.json({ success: true, id: messageId })
  } catch (error) {
    console.error('Delete message error:', error)
    return NextResponse.json(
      { error: 'Failed to delete message' },
      { status: 500 },
    )
  }
}
