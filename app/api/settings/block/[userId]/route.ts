import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { userId } = await params;
  if (userId === session.user.id) {
    return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400 });
  }

  await prisma.blockedUser.upsert({
    where: {
      blockerId_blockedUserId: {
        blockerId: session.user.id,
        blockedUserId: userId,
      },
    },
    create: {
      blockerId: session.user.id,
      blockedUserId: userId,
    },
    update: {},
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { userId } = await params;
  await prisma.blockedUser.deleteMany({
    where: {
      blockerId: session.user.id,
      blockedUserId: userId,
    },
  });

  return NextResponse.json({ success: true });
}
