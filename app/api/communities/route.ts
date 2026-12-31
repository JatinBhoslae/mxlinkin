import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const groups = await prisma.group.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      _count: {
        select: {
          members: true,
        },
      },
      members: {
        where: { userId: session.user.id, status: 'ACTIVE' },
        select: { id: true },
        take: 1,
      },
    },
  });

  return NextResponse.json(
    groups.map((group) => ({
      id: group.id,
      name: group.name,
      description: group.description ?? '',
      category: 'General',
      membersCount: group._count.members,
      isMember: group.members.length > 0,
    })),
  );
}
