import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
  }

  try {
    const { recipientIds, subject, message, isPremiumOnly } = await req.json()

    if (!Array.isArray(recipientIds)) {
      return NextResponse.json(
        { error: 'Invalid recipient IDs' },
        { status: 400 })
    }

    // Check user has InMail credits (premium feature)
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { premiumTier: true }
    })

    if (!user?.premiumTier || user.premiumTier === 'FREE') {
      return NextResponse.json(
        { error: 'Premium subscription required' },
        { status: 403 })
    }

    const results = []

    for (const recipientId of recipientIds) {
      try {
        const conversation = await prisma.conversation.create({
          data: {
            participants: {
              create: [
                { userId: session.user.id },
                { userId: recipientId }
              ]
            },
            messages: {
              create: {
                senderId: session.user.id,
                authorId: session.user.id,
                content: message,
                isInMail: true
              }
            }
          }
        })

        results.push({ recipientId, success: true, conversationId: conversation.id })
      } catch (error) {
        results.push({ recipientId, success: false, error: String(error) })
      }
    }

    return NextResponse.json({ results })
  } catch (error) {
    console.error('Bulk InMail error:', error)
    return NextResponse.json(
        { error: 'Failed to send InMails' },
        { status: 500 })
  }
}
