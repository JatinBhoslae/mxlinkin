import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  await prisma.follow.upsert({
    where: {
      followerId_followeeId: {
        followerId: session.user.id,
        followeeId: id,
      },
    },
    update: {},
    create: { followerId: session.user.id, followeeId: id },
  });
  return NextResponse.json({ success: true });
}
