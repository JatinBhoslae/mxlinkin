import { auth } from '@/lib/api-auth';
import { removePostFromCollection } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

// DELETE /api/saved-items/collections/[collectionId]/posts/[postId] - Remove post from collection
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string; postId: string }> }
) {
  try {
    const { collectionId, postId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await removePostFromCollection(
      postId,
      collectionId,
      session.user.id
    );

    return NextResponse.json({
      success: true,
      data: result,
      message: 'Post removed from collection'
    });
  } catch (error: any) {
    console.error('Error removing post from collection:', error);
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    return NextResponse.json(
      { error: 'Failed to remove post from collection' },
      { status: 500 }
    );
  }
}
