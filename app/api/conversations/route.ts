import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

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
    const includeArchived = searchParams.get('includeArchived') === 'true'

    // Get all conversations where user is a participant
    const conversations = await prisma.conversationParticipant.findMany({
      where: {
        userId: currentUserId,
        ...(includeArchived ? {} : { archivedAt: null }),
      },
      include: {
        conversation: {
          include: {
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 1
            },
            participants: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    image: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        conversation: {
          updatedAt: 'desc'
        }
      }
    });

    // Get unread counts for all conversations
    const conversationIds = conversations.map(c => c.conversationId)
    const unreadCounts = await prisma.message.groupBy({
      by: ['conversationId'],
      where: {
        conversationId: { in: conversationIds },
        senderId: { not: session.user.id },
        readStatuses: {
          none: {
            userId: currentUserId
          }
        }
      },
      _count: {
        id: true
      }
    })

    const unreadMap = new Map(
      unreadCounts.map(u => [u.conversationId, u._count.id])
    )

    // Transform data to match frontend expectations
    const conversationDetails = conversations.map((conv) => {
      const otherParticipants = conv.conversation.participants.filter(
        (p) => p.userId !== currentUserId
      )

      const lastMessage = conv.conversation.messages[0]

      return {
        id: conv.conversationId,
        participantId: otherParticipants[0]?.userId,
        participantName: otherParticipants[0]?.user.name || 'Unknown',
        participantImage: otherParticipants[0]?.user.image,
        lastMessage: lastMessage?.content,
        lastMessageTime: lastMessage?.createdAt,
        unreadCount: unreadMap.get(conv.conversationId) || 0,
        archivedAt: conv.archivedAt,
        mutedUntil: conv.mutedUntil,
        isMuted: !!conv.mutedUntil && conv.mutedUntil.getTime() > Date.now(),
        isOnline: false, // Will be populated by Socket.IO
      }
    })

    return NextResponse.json({
      conversations: conversationDetails
    })
  } catch (error) {
    console.error('Error fetching conversations:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { recipientId } = await req.json()

    if (!recipientId) {
      return NextResponse.json(
        { error: 'recipientId required' },
        { status: 400 }
      )
    }

    // Check if conversation already exists between these two users
    const existingConversation = await prisma.conversation.findFirst({
      where: {
        AND: [
          {
            participants: {
              some: {
                userId: session.user.id
              }
            }
          },
          {
            participants: {
              some: {
                userId: recipientId
              }
            }
          }
        ],
        participants: {
          every: {
            userId: {
              in: [session.user.id, recipientId]
            }
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        }
      }
    })

    if (existingConversation) {
      return NextResponse.json({
        conversation: existingConversation
      })
    }

    // Create new conversation with both participants
    const newConversation = await prisma.conversation.create({
      data: {
        participants: {
          create: [
            { userId: session.user.id },
            { userId: recipientId }
          ]
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json({
      conversation: newConversation
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating conversation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
