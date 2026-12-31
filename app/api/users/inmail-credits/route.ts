// InMail Credits - Premium messaging credits system
import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { action, creditsToAdd, recipientId, messageContent } = await req.json()

    // Add InMail credits
    if (action === 'ADD_CREDITS') {
      if (!creditsToAdd || creditsToAdd <= 0) {
        return NextResponse.json(
        { error: 'Invalid credits amount' },
        { status: 400 })
      }

      let credits = await prisma.inMailCredits.findUnique({
        where: { userId: session.user.id }
      })

      const nextRefill = new Date()
      nextRefill.setDate(nextRefill.getDate() + 30)

      if (!credits) {
        credits = await prisma.inMailCredits.create({
          data: {
            userId: session.user.id,
            available: creditsToAdd,
            total: creditsToAdd,
            used: 0,
            nextRefill
          }
        })
      } else {
        credits = await prisma.inMailCredits.update({
          where: { userId: session.user.id },
          data: {
            available: { increment: creditsToAdd }
          }
        })
      }

      return NextResponse.json({ credits })
    }

    // Send InMail message
    if (action === 'SEND_INMAIL') {
      if (!recipientId || !messageContent) {
        return NextResponse.json(
          { error: 'Recipient and message content required' },
          { status: 400 }
        );
      }

      const credits = await prisma.inMailCredits.findUnique({
        where: { userId: session.user.id }
      })

      if (!credits || credits.available < 1) {
        return NextResponse.json(
        { error: 'Insufficient InMail credits' },
        { status: 400 }
      )
      }

      // Create InMail message log
      const inMail = await prisma.inMailLog.create({
        data: {
          senderId: session.user.id,
          recipientId,
          subject: 'InMail',
          conversationId: `${session.user.id}-${recipientId}` as any
        }
      })

      // Deduct credits
      await prisma.inMailCredits.update({
        where: { userId: session.user.id },
        data: {
          available: { decrement: 1 }
        }
      })

      return NextResponse.json({ inMail, creditsUsed: 1 })
    }

    return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 })
  } catch (err) {
    console.error('Failed to process InMail credits:', err)
    return NextResponse.json(
        { error: 'Failed to process InMail' },
        { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const type = searchParams.get('type')

    if (type === 'CREDITS') {
      let credits = await prisma.inMailCredits.findUnique({
        where: { userId: session.user.id }
      })

      if (!credits) {
        const nextRefill = new Date()
        nextRefill.setDate(nextRefill.getDate() + 30)
        
        credits = await prisma.inMailCredits.create({
          data: {
            userId: session.user.id,
            available: 0,
            total: 0,
            used: 0,
            nextRefill
          }
        })
      }

      return NextResponse.json({ credits })
    }

    if (type === 'MESSAGES') {
      const inMails = await prisma.inMailLog.findMany({
        where: {
          OR: [
            { senderId: session.user.id },
            { recipientId: session.user.id }
          ]
        },
        orderBy: { sentAt: 'desc' }
      });

      return NextResponse.json({ inMails })
    }

    return NextResponse.json(
        { error: 'Type parameter required' },
        { status: 400 })
  } catch (err) {
    console.error('Failed to fetch InMail data:', err)
    return NextResponse.json(
        { error: 'Failed to fetch data' },
        { status: 500 })
  }
}
