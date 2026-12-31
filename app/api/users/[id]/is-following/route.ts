import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await params;
  const row = await prisma.follow.findUnique({
    where: {
      followerId_followeeId: {
        followerId: session.user.id,
        followeeId: id,
      },
    },
  });
  return NextResponse.json({ isFollowing: !!row });
}
