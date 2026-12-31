import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { checkPremiumAccess, getUserPremiumTier } from '@/lib/premium-middleware'
import {
  ensureInMailCredits,
  findOrCreateDirectConversation,
  getSentInMailMessages,
  spendInMailCredit,
} from '@/lib/inmail'

function parseSubjectAndBody(content: string): { subject: string; body: string } {
  if (content.startsWith('Subject: ')) {
    const [firstLine, ...rest] = content.split('\n')
    return {
      subject: firstLine.replace('Subject: ', '').trim(),
      body: rest.join('\n').trim(),
    }
  }

  return { subject: 'InMail', body: content }
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const messages = await getSentInMailMessages(session.user.id)
  return NextResponse.json(
    messages.map((message) => {
      const parsed = parseSubjectAndBody(message.messageContent)
      return {
        id: message.id,
        recipientId: message.recipientId,
        recipientName: message.recipient?.name || 'MXLinkin Member',
        recipientImage: message.recipient?.photoUrl,
        subject: parsed.subject,
        body: parsed.body,
        isRead: false,
        isReplied: false,
        sentAt: message.createdAt,
      }
    })
  )
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const payload = await req.json().catch(() => null)
  const recipientId = typeof payload?.recipientId === 'string' ? payload.recipientId.trim() : ''
  const subject = typeof payload?.subject === 'string' ? payload.subject.trim() : ''
  const body = typeof payload?.body === 'string' ? payload.body.trim() : ''

  if (!recipientId || !body) {
    return NextResponse.json({ error: 'recipientId and body are required' }, { status: 400 })
  }

  if (recipientId === session.user.id) {
    return NextResponse.json({ error: 'Cannot send InMail to yourself' }, { status: 400 })
  }

  const recipient = await prisma.user.findUnique({ where: { id: recipientId }, select: { id: true } })
  if (!recipient) {
    return NextResponse.json({ error: 'Recipient not found' }, { status: 404 })
  }

  const access = await checkPremiumAccess('INMAIL_BASIC')
  if (!access.hasAccess) {
    return NextResponse.json({ error: 'InMail requires premium subscription' }, { status: 403 })
  }

  const tier = await getUserPremiumTier()
  const credits = await ensureInMailCredits(session.user.id, tier)
  if (credits.available <= 0) {
    return NextResponse.json({ error: 'No InMail credits available' }, { status: 403 })
  }

  const conversationId = await findOrCreateDirectConversation(session.user.id, recipientId)
  const content = subject ? `Subject: ${subject}\n\n${body}` : body

  const createdMessage = await prisma.message.create({
    data: {
      conversationId,
      authorId: session.user.id,
      senderId: session.user.id,
      content,
      isInMail: true,
    },
    select: { id: true },
  })

  await spendInMailCredit(session.user.id)
  await prisma.inMailLog.create({
    data: {
      senderId: session.user.id,
      recipientId,
      subject: subject || null,
      conversationId,
    },
  })

  return NextResponse.json({ success: true, messageId: createdMessage.id, conversationId }, { status: 201 })
}
