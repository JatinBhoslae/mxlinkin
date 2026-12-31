import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-rbac';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ reportId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rbac = await requireAdmin(session.user.id);
  if (rbac) {
    return NextResponse.json({ error: rbac.error }, { status: rbac.status });
  }

  const { reportId } = await params;
  const body = await req.json().catch(() => ({}));
  const action = body?.action === 'DISMISS' ? 'DISMISS' : 'REMOVE_CONTENT';
  const reason = typeof body?.reason === 'string' ? body.reason : 'Resolved by admin action';

  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }

  const status = action === 'DISMISS' ? 'DISMISSED' : 'RESOLVED';
  const updated = await prisma.report.update({
    where: { id: reportId },
    data: {
      status,
      resolvedById: session.user.id,
      resolvedAt: new Date(),
    },
  });

  await prisma.moderationLog.create({
    data: {
      reportId,
      moderatorId: session.user.id,
      targetUserId: report.reportedUserId ?? undefined,
      contentType: report.contentType,
      contentId: report.contentId,
      action,
      reason,
      notes: typeof body?.notes === 'string' ? body.notes : null,
    },
  });

  return NextResponse.json({ success: true, report: updated, action });
}
