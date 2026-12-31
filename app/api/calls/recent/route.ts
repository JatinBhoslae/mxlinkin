import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;

  const rows = await prisma.videoCall.findMany({
    where: { participants: { some: { userId } } },
    orderBy: { createdAt: 'desc' },
    take: 10,
    include: {
      host: { select: { id: true, name: true } },
      participants: { include: { user: { select: { id: true, name: true } } } },
    },
  });

  const calls = rows.map((item) => {
    const recipient = item.participants.find((participant) => participant.userId !== userId);
    return {
      id: item.id,
      callerId: item.hostId,
      callerName: item.host?.name ?? 'Unknown',
      recipientId: recipient?.userId ?? userId,
      recipientName: recipient?.user?.name ?? 'Unknown',
      callType: item.title?.toLowerCase().includes('video') ? 'video' : 'audio',
      status: item.status === 'ACTIVE' ? 'active' : item.status === 'SCHEDULED' ? 'incoming' : 'ended',
      startedAt: item.startedAt ?? item.createdAt,
      endedAt: item.endedAt,
      durationSeconds:
        item.endedAt && item.startedAt
          ? Math.max(0, Math.floor((item.endedAt.getTime() - item.startedAt.getTime()) / 1000))
          : 0,
    };
  });

  return NextResponse.json({ calls });
}
