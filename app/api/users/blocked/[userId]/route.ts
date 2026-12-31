// Unblock User
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { userId } = await params;

  await prisma.blockedUser.deleteMany({
    where: {
      blockerId: session.user.id,
      blockedUserId: userId
    }
  });

  return NextResponse.json({ success: true });
}
