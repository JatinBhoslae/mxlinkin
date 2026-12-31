import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const recipientId = typeof body?.recipientId === 'string' ? body.recipientId : null;
  const callType = body?.callType === 'video' ? 'video' : 'audio';

  if (!recipientId) {
    return NextResponse.json({ error: 'recipientId is required' }, { status: 400 });
  }

  const call = await prisma.videoCall.create({
    data: {
      hostId: session.user.id,
      title: `${callType === 'video' ? 'Video' : 'Audio'} Call`,
      status: 'ACTIVE',
      participants: {
        create: [
          { userId: session.user.id, role: 'HOST', joinedAt: new Date() },
          { userId: recipientId, role: 'PARTICIPANT' },
        ],
      },
    },
    include: {
      participants: true,
    },
  });

  return NextResponse.json({
    id: call.id,
    callerId: session.user.id,
    recipientId,
    callType,
    startedAt: call.createdAt,
    participantIds: call.participants.map((item) => item.userId),
  }, { status: 201 });
}
