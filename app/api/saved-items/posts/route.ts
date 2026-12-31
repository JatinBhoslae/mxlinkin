import { auth } from '@/lib/api-auth';
import { savePost, getSavedPosts } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/saved-items/posts - Get saved posts for the current user
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const collectionId = searchParams.get('collectionId') || undefined;
    const offset = (page - 1) * limit;

    const result = await getSavedPosts(session.user.id, limit, offset, collectionId);

    return NextResponse.json({
      success: true,
      data: result.posts,
      pagination: {
        page,
        limit,
        total: result.total
      }
    });
  } catch (error) {
    console.error('Error fetching saved posts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch saved posts' },
      { status: 500 }
    );
  }
}

// POST /api/saved-items/posts - Save a post
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { postId, collectionId } = body;

    if (!postId) {
      return NextResponse.json(
        { error: 'postId is required' },
        { status: 400 }
      );
    }

    const savedPost = await savePost(session.user.id, postId, collectionId);

    return NextResponse.json({
      success: true,
      data: savedPost
    });
  } catch (error) {
    console.error('Error saving post:', error);
    return NextResponse.json(
      { error: 'Failed to save post' },
      { status: 500 }
    );
  }
}
