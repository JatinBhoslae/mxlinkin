import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ leadId: string; tag: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { leadId, tag } = await params;
  const salesTag = await prisma.salesTag.findFirst({
    where: {
      userId: session.user.id,
      name: tag,
    },
    select: { id: true },
  });

  if (!salesTag) {
    return NextResponse.json({ error: 'Tag not found' }, { status: 404 });
  }

  const deleted = await prisma.salesLeadTag.deleteMany({
    where: {
      leadId,
      tagId: salesTag.id,
    },
  });

  if (!deleted.count) {
    return NextResponse.json({ error: 'Tag mapping not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, leadId, tag });
}
