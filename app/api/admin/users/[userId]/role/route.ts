import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-rbac';

export async function PATCH(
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
  const isAdmin = typeof body?.isAdmin === 'boolean' ? body.isAdmin : null;

  if (isAdmin === null) {
    return NextResponse.json({ error: 'isAdmin boolean is required' }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { isAdmin },
    select: { id: true, email: true, isAdmin: true },
  });

  await prisma.moderationLog.create({
    data: {
      moderatorId: session.user.id,
      targetUserId: userId,
      action: 'DISMISS',
      reason: `Admin privilege ${isAdmin ? 'granted' : 'revoked'}`,
    },
  });

  return NextResponse.json({ success: true, user });
}
