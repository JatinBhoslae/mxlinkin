import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const blocked = await prisma.blockedUser.findMany({
    where: { blockerId: session.user.id },
    orderBy: { createdAt: 'desc' },
  });

  const ids = blocked.map((item) => item.blockedUserId);
  const users = ids.length
    ? await prisma.user.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true, image: true },
      })
    : [];

  const userMap = new Map(users.map((user) => [user.id, user]));

  return NextResponse.json(
    blocked.map((item) => ({
      userId: item.blockedUserId,
      name: userMap.get(item.blockedUserId)?.name ?? 'Blocked User',
      image: userMap.get(item.blockedUserId)?.image ?? null,
      blockedAt: item.createdAt,
    }))
  );
}
