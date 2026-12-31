import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { removePostFromCollection } from '@/lib/collection-service';
import { NextRequest, NextResponse } from 'next/server';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string; itemId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { collectionId, itemId } = await params;

  const byCollectionPostId = await prisma.collectionPost.findFirst({
    where: { id: itemId, collectionId },
    select: { postId: true },
  });

  const postId = byCollectionPostId?.postId || itemId;
  await removePostFromCollection(collectionId, postId, session.user.id);

  return NextResponse.json({ success: true });
}
