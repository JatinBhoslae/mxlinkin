import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { requirePremium, getInMailCreditsRemaining } from '@/lib/premium-middleware'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/messaging/inmail - Get InMail credits and usage
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const credits = await getInMailCreditsRemaining()
    const tier = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { premiumTier: true }
    })

    return NextResponse.json({
      tier: tier?.premiumTier || 'FREE',
      credits,
      canSendInMail: credits.remaining > 0
    })
  } catch (error) {
    console.error('Error fetching InMail credits:', error)
    return NextResponse.json(
        { error: 'Failed to fetch InMail credits' },
        { status: 500 }
      )
  }
}

// POST /api/messaging/inmail - Send an InMail message
export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    // Check premium access
    const accessError = await requirePremium('INMAIL_BASIC')
    if (accessError) return accessError

    // Check credits
    const credits = await getInMailCreditsRemaining()
    if (credits.remaining <= 0) {
      return NextResponse.json(
        {
          error: 'No InMail credits remaining',
          used: credits.used,
          total: credits.total,
          upgradeUrl: '/premium'
        },
        { status: 403 }
      )
    }

    const { recipientId, subject, content } = await req.json()

    if (!recipientId || !subject || !content) {
      return NextResponse.json(
        { error: 'Recipient, subject, and content are required' },
        { status: 400 }
      )
    }

    // Check if recipient exists
    const recipient = await prisma.user.findUnique({
      where: { id: recipientId }
    })

    if (!recipient) {
      return NextResponse.json(
        { error: 'Recipient not found' },
        { status: 404 })
    }

    // Create or get conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        participants: {
          every: {
            userId: {
              in: [session.user.id, recipientId]
            }
          }
        }
      }
    })

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          participants: {
            create: [
              { userId: session.user.id }, { userId: recipientId }
            ]
          }
        }
      })
    }

    // Send InMail (prepend subject to content)
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: session.user.id,
        authorId: session.user.id,
        content: `**${subject}**\n\n${content}`,
        isInMail: true,
        sentAt: new Date()
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            image: true,
            email: true
          }
        }
      }
    });

    // Create notification for recipient
    await prisma.notification.create({
      data: {
        userId: recipientId,
        type: 'NEW_MESSAGE',
        data: {
          title: `InMail from ${session.user.name}`,
          content: subject,
          link: `/messages/${conversation.id}`,
          senderId: session.user.id
        }
      }
    })

    return NextResponse.json({
      message,
      creditsRemaining: credits.remaining - 1
    })
  } catch (error) {
    console.error('Error sending InMail:', error)
    return NextResponse.json(
        { error: 'Failed to send InMail' },
        { status: 500 }
      )
  }
}
