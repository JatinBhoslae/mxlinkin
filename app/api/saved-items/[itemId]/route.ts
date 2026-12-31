import { auth } from '@/lib/api-auth';
import { unsaveJob, unsavePost } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { itemId } = await params;
  await Promise.allSettled([
    unsavePost(session.user.id, itemId),
    unsaveJob(session.user.id, itemId),
  ]);

  return NextResponse.json({ success: true });
}
