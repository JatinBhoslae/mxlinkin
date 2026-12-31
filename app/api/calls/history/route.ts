import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

function toCall(item: any, userId: string) {
  const recipient = item.participants.find((participant: any) => participant.userId !== userId);
  const durationSeconds =
    item.endedAt && item.startedAt
      ? Math.max(0, Math.floor((item.endedAt.getTime() - item.startedAt.getTime()) / 1000))
      : 0;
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
    durationSeconds,
  };
}

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const userId = session.user.id;

  const { searchParams } = new URL(req.url);
  const page = Number(searchParams.get('page') ?? '1');
  const pageSize = Number(searchParams.get('pageSize') ?? '20');
  const skip = Math.max(0, (page - 1) * pageSize);

  const where = { participants: { some: { userId } } } as const;

  const [total, rows] = await Promise.all([
    prisma.videoCall.count({ where }),
    prisma.videoCall.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: pageSize,
      include: {
        host: { select: { id: true, name: true } },
        participants: { include: { user: { select: { id: true, name: true } } } },
      },
    }),
  ]);

  return NextResponse.json({
    calls: rows.map((row) => toCall(row, userId)),
    total,
    page,
    pageSize,
  });
}
