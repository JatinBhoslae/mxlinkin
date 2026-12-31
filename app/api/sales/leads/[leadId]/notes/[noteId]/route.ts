import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ leadId: string; noteId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { leadId, noteId } = await params;
  const result = await prisma.salesNote.deleteMany({
    where: {
      id: noteId,
      leadId,
      userId: session.user.id,
    },
  });

  if (!result.count) {
    return NextResponse.json({ error: 'Note not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, leadId, noteId });
}
