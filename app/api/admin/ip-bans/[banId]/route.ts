// Remove IP Ban
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/admin-rbac';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ banId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const rbac = await requireAdmin(session.user.id);
  if (rbac) {
    return NextResponse.json({ error: rbac.error }, { status: rbac.status });
  }

  const { banId } = await params;

  await prisma.ipBan.delete({ where: { id: banId } }).catch(() => null);

  return NextResponse.json({ success: true });
}
