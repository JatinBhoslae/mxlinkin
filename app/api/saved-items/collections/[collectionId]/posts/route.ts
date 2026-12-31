import { auth } from '@/lib/api-auth';
import { addPostToCollection, removePostFromCollection } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

// POST /api/saved-items/collections/[collectionId]/posts - Add post to collection
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ collectionId: string }> }
) {
  try {
    const { collectionId } = await params;
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { postId } = body;

    if (!postId) {
      return NextResponse.json(
        { error: 'postId is required' },
        { status: 400 }
      );
    }

    const savedPost = await addPostToCollection(
      postId,
      collectionId,
      session.user.id
    );

    return NextResponse.json({
      success: true,
      data: savedPost
    });
  } catch (error: any) {
    console.error('Error adding post to collection:', error);
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    if (error.message === 'Post not saved by user') {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Failed to add post to collection' },
      { status: 500 }
    );
  }
}
