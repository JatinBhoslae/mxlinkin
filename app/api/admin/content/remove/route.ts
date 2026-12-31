import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-rbac';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rbac = await requireAdmin(session.user.id);
  if (rbac) {
    return NextResponse.json({ error: rbac.error }, { status: rbac.status });
  }

  const body = await req.json().catch(() => ({}));
  const contentType = typeof body?.contentType === 'string' ? body.contentType.toLowerCase() : null;
  const contentId = typeof body?.contentId === 'string' ? body.contentId : null;
  const reason = typeof body?.reason === 'string' ? body.reason : 'Removed by admin';

  if (!contentType || !contentId) {
    return NextResponse.json({ error: 'contentType and contentId are required' }, { status: 400 });
  }

  let removed = 0;
  if (contentType === 'post') {
    const result = await prisma.post.deleteMany({ where: { id: contentId } });
    removed = result.count;
  } else if (contentType === 'comment') {
    const result = await prisma.comment.deleteMany({ where: { id: contentId } });
    removed = result.count;
  } else if (contentType === 'article') {
    const result = await prisma.article.updateMany({
      where: { id: contentId },
      data: { isDraft: true },
    });
    removed = result.count;
  } else {
    return NextResponse.json({ error: 'Unsupported contentType' }, { status: 400 });
  }

  if (!removed) {
    return NextResponse.json({ error: 'Content not found' }, { status: 404 });
  }

  await prisma.moderationLog.create({
    data: {
      moderatorId: session.user.id,
      contentType,
      contentId,
      action: 'REMOVE_CONTENT',
      reason,
      notes: typeof body?.notes === 'string' ? body.notes : null,
    },
  });

  return NextResponse.json({ success: true, contentType, contentId });
}
