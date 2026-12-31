import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-rbac';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rbac = await requireAdmin(session.user.id);
  if (rbac) {
    return NextResponse.json({ error: rbac.error }, { status: rbac.status });
  }

  const { userId } = await params;
  if (userId === session.user.id) {
    return NextResponse.json({ error: 'Cannot ban self' }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      status: 'BANNED',
      suspendedUntil: null,
      suspensionReason: 'Banned by admin',
    },
    select: { id: true, email: true, status: true, suspensionReason: true },
  });

  await prisma.moderationLog.create({
    data: {
      moderatorId: session.user.id,
      targetUserId: userId,
      action: 'BAN_USER',
      reason: 'Banned by admin endpoint',
    },
  });

  return NextResponse.json({ success: true, user });
}
