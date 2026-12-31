// QA remediation: recipient privacy preference.
import { viewerPrivacy } from '@/lib/qa-privacy'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/messaging/conversations/[conversationId]/messages
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { conversationId } = await params
    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Verify user is participant
    const participant = await prisma.conversationParticipant.findFirst({
      where: { conversationId, userId: session.user.id }
    })

    if (!participant) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      include: {
        author: { select: { id: true, name: true, image: true } },
        readStatuses: {
          select: {
            userId: true,
            readAt: true,
            user: { select: { id: true, name: true, image: true } }
          }
        },
        attachments: {
          select: {
            id: true,
            fileName: true,
            fileUrl: true,
            fileSize: true,
            fileType: true,
            uploadedAt: true
          }
        }
      },
      orderBy: { createdAt: 'asc' },
      skip: offset,
      take: limit
    });

    // Mark messages as read by creating MessageReadStatus records
    const messageIds = messages.map((m) => m.id)
    const existingReadStatuses = await prisma.messageReadStatus.findMany({
      where: {
        messageId: { in: messageIds },
        userId: session.user.id
      }
    })

    const existingMessageIds = new Set(
      existingReadStatuses.map((rs) => rs.messageId)
    )

    const messagesToMark = messageIds.filter(
      (msgId) => !existingMessageIds.has(msgId)
    )

    if (messagesToMark.length > 0) {
      const userId = session.user?.id;
      if (userId) {
        await prisma.messageReadStatus.createMany({
          data: messagesToMark.map((msgId) => ({
            messageId: msgId,
            userId: userId
          })),
          skipDuplicates: true
        })
      }
    }

    const formattedMessages = messages.map((m) => ({
      id: m.id,
      content: m.content,
      createdAt: m.createdAt,
      status: m.status,
      author: m.author,
      readBy: m.readStatuses,
      attachments: m.attachments
    }))

    return NextResponse.json({ messages: formattedMessages })
  } catch (error) {
    console.error('Fetch messages error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch messages' },
        { status: 500 })
  }
}

// POST /api/messaging/conversations/[conversationId]/messages - send message
// QA remediation (POST): recipient privacy preference.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { conversationId } = await params
    const body = await req.json()
    const { content, attachments } = body

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Message content is required' },
        { status: 400 })
    }

    // Verify user is participant
    const participant = await prisma.conversationParticipant.findFirst({
      where: { conversationId, userId: session.user.id }
    })

    if (!participant) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // QA: check current recipient preferences before sending in an existing direct conversation.
    const participants = await prisma.conversationParticipant.findMany({where:{conversationId},select:{userId:true}})
    if (participants.length === 2) { const recipient = participants.find(p=>p.userId!==session.user.id); if (recipient && !(await viewerPrivacy(recipient.userId,session.user.id)).canMessage) return NextResponse.json({error:"This member does not accept messages from non-connections."},{status:403}) }
    const message = await prisma.message.create({
      data: {
        conversationId,
        authorId: session.user.id,
        senderId: session.user.id,
        content: content.trim(),
        status: 'SENT',
        attachments: attachments
          ? {
              createMany: {
                data: attachments.map(
                  (att: { fileName: string; fileUrl: string; fileSize?: number; fileType?: string }) => ({
                    fileName: att.fileName,
                    fileUrl: att.fileUrl,
                    fileSize: att.fileSize,
                    fileType: att.fileType
                  })
                )
              }
            }
          : undefined
      },

      include: {
        author: { select: { id: true, name: true, image: true } },
        attachments: { select: { id: true, fileName: true, fileUrl: true, fileSize: true, fileType: true } },
        readStatuses: { select: { userId: true, readAt: true } }
      }
    })

    // Update conversation's updatedAt for sorting
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    })

    return NextResponse.json(
      {
        id: message.id,
        content: message.content,
        createdAt: message.createdAt,
        status: message.status,
        author: message.author,
        readBy: message.readStatuses,
        attachments: message.attachments
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Send message error:', error)
    return NextResponse.json(
        { error: 'Failed to send message' },
        { status: 500 })
  }
}
