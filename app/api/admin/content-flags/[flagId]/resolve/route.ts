import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-rbac';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ flagId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rbac = await requireAdmin(session.user.id);
  if (rbac) {
    return NextResponse.json({ error: rbac.error }, { status: rbac.status });
  }

  const { flagId } = await params;
  const body = await req.json().catch(() => ({}));

  const report = await prisma.report.findUnique({ where: { id: flagId } });
  if (!report) {
    return NextResponse.json({ error: 'Flag not found' }, { status: 404 });
  }

  const status = body?.dismiss === true ? 'DISMISSED' : 'RESOLVED';
  const action = body?.dismiss === true ? 'DISMISS' : 'REMOVE_CONTENT';

  const updated = await prisma.report.update({
    where: { id: flagId },
    data: {
      status,
      resolvedById: session.user.id,
      resolvedAt: new Date(),
    },
  });

  await prisma.moderationLog.create({
    data: {
      reportId: flagId,
      moderatorId: session.user.id,
      targetUserId: report.reportedUserId ?? undefined,
      contentType: report.contentType,
      contentId: report.contentId,
      action,
      reason: typeof body?.reason === 'string' ? body.reason : 'Content flag resolved',
      notes: typeof body?.notes === 'string' ? body.notes : null,
    },
  });

  return NextResponse.json({ success: true, report: updated });
}
