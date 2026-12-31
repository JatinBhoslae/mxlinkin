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
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      status: 'ACTIVE',
      suspendedUntil: null,
      suspensionReason: null,
    },
    select: { id: true, email: true, status: true },
  });

  await prisma.moderationLog.create({
    data: {
      moderatorId: session.user.id,
      targetUserId: userId,
      action: 'DISMISS',
      reason: 'User unbanned by admin endpoint',
    },
  });

  return NextResponse.json({ success: true, user });
}
