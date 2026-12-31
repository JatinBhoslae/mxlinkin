import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { itemId } = await params;
  const body = await req.json().catch(() => ({}));
  const collectionId = body?.collectionId;

  if (!collectionId) {
    return NextResponse.json({ error: 'collectionId is required' }, { status: 400 });
  }

  const updated = await prisma.savedPost.updateMany({
    where: { userId: session.user.id, postId: itemId },
    data: { collectionId },
  });

  return NextResponse.json({ success: true, updated: updated.count });
}
