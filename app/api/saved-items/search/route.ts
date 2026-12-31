import { auth } from '@/lib/api-auth';
import { searchSavedPosts } from '@/lib/saved-items-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/saved-items/search - Search saved posts
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;

    if (!query || query.length < 1) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    const result = await searchSavedPosts(session.user.id, query, limit, offset);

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
    console.error('Error searching saved posts:', error);
    return NextResponse.json(
      { error: 'Failed to search saved posts' },
      { status: 500 }
    );
  }
}
