// InMail Credits System - Premium messaging
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { getUserPremiumTier, INMAIL_CREDITS } from '@/lib/premium-middleware';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const credits = await prisma.inMailCredits.findUnique({
    where: { userId: session.user.id }
  });

  const tier = await getUserPremiumTier();
  const defaultCredits = INMAIL_CREDITS[tier] ?? 0;
  const monthlyRefill = defaultCredits;

  return NextResponse.json({
    available: credits?.available || defaultCredits,
    total: credits?.total || defaultCredits,
    used: credits?.used || 0,
    monthlyRefill,
    lastRefill: credits?.lastRefill || new Date(),
    nextRefill: credits?.nextRefill || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { recipientId, subject, message } = await req.json();

  if (!recipientId || !message) {
    return NextResponse.json(
        { error: 'Recipient and message required' },
        { status: 400 });
  }

  // Check credits
  const credits = await prisma.inMailCredits.findUnique({
    where: { userId: session.user.id }
  });

  if (!credits || credits.available <= 0) {
    return NextResponse.json(
        { error: 'Insufficient InMail credits' },
        { status: 403 });
  }

  // Send InMail (create conversation and message)
  const conversation = await prisma.conversation.create({
    data: {
      id: crypto.randomUUID(),
      participants: {
        create: [
          {
            id: crypto.randomUUID(),
            userId: session.user.id
          },
          {
          id: crypto.randomUUID(),
            userId: recipientId
          }
        ]
      },
      messages: {
        create: {
          id: crypto.randomUUID(),
          authorId: session.user.id,
          senderId: session.user.id,
          content: message,
          isInMail: true
        }
      }
    }
  });

  // Deduct credit
  await prisma.inMailCredits.update({
    where: { userId: session.user.id },
    data: {
      available: { decrement: 1 }
    }
  });

  // Log InMail
  await prisma.inMailLog.create({
    data: {
      id: crypto.randomUUID(),
      senderId: session.user.id,
      recipientId,
      subject,
      conversationId: conversation.id
    }
  });

  return NextResponse.json({
    success: true,
    conversationId: conversation.id,
    creditsRemaining: credits.available - 1
  });
}
