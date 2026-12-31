// Conversation Mute/Unmute
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { conversationId } = await params;
  const body = await req.json().catch(() => ({}));
  const hours = Number(body?.hours ?? 24);
  const muteHours = Number.isFinite(hours) && hours > 0 ? hours : 24;
  const mutedUntil = new Date(Date.now() + muteHours * 60 * 60 * 1000);

  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId: session.user.id,
      },
    },
  });

  if (!participant) {
    return NextResponse.json(
      { error: 'Conversation not found' },
      { status: 404 },
    );
  }

  await prisma.conversationParticipant.update({
    where: { id: participant.id },
    data: { mutedUntil },
  });

  return NextResponse.json({ success: true, mutedUntil });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { conversationId } = await params;

  const participant = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId: session.user.id,
      },
    },
  });

  if (!participant) {
    return NextResponse.json(
      { error: 'Conversation not found' },
      { status: 404 },
    );
  }

  await prisma.conversationParticipant.update({
    where: { id: participant.id },
    data: { mutedUntil: null },
  });

  return NextResponse.json({ success: true, mutedUntil: null });
}
