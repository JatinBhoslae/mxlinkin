import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-rbac';

export async function POST(
  req: NextRequest,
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
  const body = await req.json().catch(() => ({}));
  const reason = typeof body?.reason === 'string' ? body.reason : 'Warning issued by admin';

  await prisma.moderationLog.create({
    data: {
      moderatorId: session.user.id,
      targetUserId: userId,
      action: 'WARN',
      reason,
      notes: typeof body?.notes === 'string' ? body.notes : null,
    },
  });

  await prisma.notification.create({
    data: {
      userId,
      type: 'ADMIN_MESSAGE',
      data: { message: reason },
    },
  });

  return NextResponse.json({ success: true, warnedUserId: userId });
}
