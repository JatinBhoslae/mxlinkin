import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function mapConnectionStatus(status: string) {
  if (status === 'ACCEPTED') return 'accepted';
  if (status === 'DECLINED' || status === 'BLOCKED') return 'declined';
  return 'pending';
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const requests = await prisma.connection.findMany({
    where: {
      OR: [
        { fromUserId: session.user.id },
        { toUserId: session.user.id },
      ],
    },
    include: {
      fromUser: { select: { id: true, name: true } },
      toUser: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return NextResponse.json(
    requests.map((item) => ({
      id: item.id,
      requesterId: item.fromUserId,
      requesterName: item.fromUser?.name || 'User',
      recipientId: item.toUserId,
      relationship: item.note || 'colleague',
      context: item.note || null,
      status: mapConnectionStatus(item.status),
      createdAt: item.createdAt,
    }))
  );
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const recipientId = body?.recipientId;
  const relationship = body?.relationship;
  const context = body?.context;

  if (!recipientId || typeof recipientId !== 'string') {
    return NextResponse.json({ error: 'recipientId is required' }, { status: 400 });
  }

  if (recipientId === session.user.id) {
    return NextResponse.json({ error: 'Cannot request yourself' }, { status: 400 });
  }

  const existing = await prisma.connection.findFirst({
    where: {
      OR: [
        { fromUserId: session.user.id, toUserId: recipientId },
        { fromUserId: recipientId, toUserId: session.user.id },
      ],
    },
  });

  const connection = existing
    ? await prisma.connection.update({
        where: { id: existing.id },
        data: {
          status: 'PENDING',
          note: [relationship, context].filter(Boolean).join(' • ') || existing.note,
        },
      })
    : await prisma.connection.create({
        data: {
          fromUserId: session.user.id,
          toUserId: recipientId,
          status: 'PENDING',
          note: [relationship, context].filter(Boolean).join(' • ') || null,
        },
      });

  const [requester, recipient] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id }, select: { name: true } }),
    prisma.user.findUnique({ where: { id: recipientId }, select: { name: true } }),
  ]);

  return NextResponse.json(
    {
      id: connection.id,
      requesterId: connection.fromUserId,
      requesterName: requester?.name || 'User',
      recipientId: connection.toUserId,
      relationship: relationship || 'colleague',
      context: context || null,
      status: 'pending',
      createdAt: connection.createdAt,
      recipientName: recipient?.name || null,
    },
    { status: 201 }
  );
}
