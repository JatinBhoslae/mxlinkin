// QA remediation: recipient privacy preference.
import { viewerPrivacy } from '@/lib/qa-privacy'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/messaging/conversations - list user's conversations
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }
    const currentUserId = session.user.id

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')
    const includeArchived = searchParams.get('includeArchived') === 'true'

    // Find all conversations this user participates in
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId: currentUserId,
            ...(includeArchived ? {} : { archivedAt: null }),
          }
        }
      },

      include: {
        participants: {
          select: {
            userId: true,
            archivedAt: true,
            mutedUntil: true,
            user: {
              select: {
                id: true,
                name: true,
                image: true,
                email: true,
                profile: {
                  select: {
                    headline: true,
                    company: true,
                  },
                },
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            content: true,
            createdAt: true,
            authorId: true,
            isInMail: true,
            author: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      skip: offset,
    })

    const formattedConversations = await Promise.all(
      conversations.map(async (conv) => {
        const selfParticipant = conv.participants.find(
          (participant) => participant.userId === currentUserId,
        )

        // Real count of unread messages for current user
        const unreadCount = await prisma.message.count({
          where: {
            conversationId: conv.id,
            authorId: { not: currentUserId },
            readStatuses: {
              none: {
                userId: currentUserId,
              },
            },
          },
        })

        return {
          id: conv.id,
          participants: conv.participants.map((participant) => ({
            id: participant.user.id,
            name: participant.user.name,
            image: participant.user.image,
            email: participant.user.email,
            headline: participant.user.profile?.headline || null,
            company: participant.user.profile?.company || null,
          })),
          lastMessage: conv.messages[0] || null,
          isInMail: Boolean(conv.messages[0]?.isInMail),
          updatedAt: conv.updatedAt,
          archivedAt: selfParticipant?.archivedAt ?? null,
          mutedUntil: selfParticipant?.mutedUntil ?? null,
          isMuted:
            !!selfParticipant?.mutedUntil &&
            selfParticipant.mutedUntil.getTime() > Date.now(),
          unreadCount,
        }
      })
    )

    return NextResponse.json({ conversations: formattedConversations })
  } catch (error) {
    console.error('Fetch conversations error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch conversations' },
        { status: 500 })
  }
}

// POST /api/messaging/conversations - create new direct conversation
// QA remediation (POST): recipient privacy preference.
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const body = await req.json()
    const { participantId } = body

    if (!participantId || participantId === session.user?.id) {
      return NextResponse.json(
        { error: 'Invalid participant' },
        { status: 400 }
      )
    }

    const userId = session.user!.id
    // QA: honor the recipient preference for new direct conversations.
    if (!(await viewerPrivacy(participantId,userId)).canMessage) return NextResponse.json({error:"This member does not accept messages from non-connections."},{status:403})

    // Check if conversation already exists (for 1:1, exactly 2 participants)
    const allConversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: { userId }
        }
      },

      include: { participants: { select: { userId: true } } }
    })

    const existing = allConversations.find((conv) => {
      const userIds = conv.participants.map((p) => p.userId)
      return (
        userIds.length === 2 &&
        userIds.includes(userId) &&
        userIds.includes(participantId)
      )
    })

    if (existing) {
      return NextResponse.json(existing)
    }

    // Create new conversation
    const conversation = await prisma.conversation.create({
      data: {
        participants: {
          createMany: {
            data: [{ userId }, { userId: participantId }]
          }
        }
      },
      include: {
        participants: {
        }
      }
    })

    return NextResponse.json(conversation, { status: 201 })
  } catch (error) {
    console.error('Create conversation error:', error)
    return NextResponse.json(
        { error: 'Failed to create conversation' },
        { status: 500 })
  }
}
