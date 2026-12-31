import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { checkPremiumAccess, getUserPremiumTier } from '@/lib/premium-middleware'
import { ensureInMailCredits, findOrCreateDirectConversation, getSentInMailMessages, spendInMailCredit } from '@/lib/inmail'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id
  const tier = await getUserPremiumTier()
  const inmailAccess = await checkPremiumAccess('INMAIL_BASIC')
  const canSendInMail = inmailAccess.hasAccess
  const credits = await ensureInMailCredits(userId, tier)
  const messages = await getSentInMailMessages(userId)

  return NextResponse.json({
    tier,
    canSendInMail,
    available: credits.available,
    totalCredits: credits.total,
    usedCredits: credits.used,
    availableCredits: credits.available,
    monthlyAllowance: credits.monthlyAllowance,
    resetDate: credits.resetDate.toISOString(),
    messages
  })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id
  const tier = await getUserPremiumTier()
  const inmailAccess = await checkPremiumAccess('INMAIL_BASIC')

  if (!inmailAccess.hasAccess) {
    return NextResponse.json(
      {
        error: 'InMail requires Premium subscription',
        upgradeRequired: true,
        requiredTier: 'premium'
      },
      { status: 403 }
    )
  }

  const payload = await req.json().catch(() => null)
  const recipientId = typeof payload?.recipientId === 'string' ? payload.recipientId.trim() : ''
  const subject = typeof payload?.subject === 'string' ? payload.subject.trim() : ''
  const message = typeof payload?.message === 'string'
    ? payload.message.trim()
    : (typeof payload?.messageContent === 'string' ? payload.messageContent.trim() : '')

  if (!recipientId || !message) {
    return NextResponse.json({ error: 'Recipient ID and message are required' }, { status: 400 })
  }

  if (recipientId === userId) {
    return NextResponse.json({ error: 'Cannot send InMail to yourself' }, { status: 400 })
  }

  const recipient = await prisma.user.findUnique({
    where: { id: recipientId },
    select: { id: true }
  })

  if (!recipient) {
    return NextResponse.json({ error: 'Recipient not found' }, { status: 404 })
  }

  const credits = await ensureInMailCredits(userId, tier)
  if (credits.available <= 0) {
    return NextResponse.json(
      {
        error: 'No InMail credits available',
        credits: {
          totalCredits: credits.total,
          usedCredits: credits.used,
          availableCredits: credits.available,
          monthlyAllowance: credits.monthlyAllowance,
          resetDate: credits.resetDate.toISOString()
        }
      },
      { status: 403 }
    )
  }

  const conversationId = await findOrCreateDirectConversation(userId, recipientId)

  const createdMessage = await prisma.message.create({
    data: {
      content: subject ? `Subject: ${subject}\n\n${message}` : message,
      conversationId,
      authorId: userId,
      senderId: userId,
      isInMail: true
    },
    select: { id: true }
  })

  await spendInMailCredit(userId)

  await prisma.inMailLog.create({
    data: {
      senderId: userId,
      recipientId,
      subject: subject || null,
      conversationId
    }
  })

  await prisma.notification.create({
    data: {
      userId: recipientId,
      type: 'NEW_MESSAGE',
      read: false,
      data: {
        actorId: userId,
        title: 'New InMail message',
        content: 'You received a new InMail message',
        entityType: 'message',
        entityId: createdMessage.id,
        conversationId
      }
    }
  })

  const updatedCredits = await ensureInMailCredits(userId, tier)

  return NextResponse.json({
    success: true,
    conversationId,
    messageId: createdMessage.id,
    credits: {
      totalCredits: updatedCredits.total,
      usedCredits: updatedCredits.used,
      availableCredits: updatedCredits.available,
      monthlyAllowance: updatedCredits.monthlyAllowance,
      resetDate: updatedCredits.resetDate.toISOString()
    }
  })
}
