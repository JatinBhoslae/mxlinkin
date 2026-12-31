import { getHashtagPosts } from '@/lib/hashtag-service';
import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/hashtags/[name]/posts - Get posts for a specific hashtag
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;
    const session = await auth();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;

    const result = await getHashtagPosts(
      name,
      limit,
      offset,
      session?.user?.id
    );

    if (result.posts.length === 0 && result.total === 0) {
      return NextResponse.json(
        { error: 'Hashtag not found' },
        { status: 404 }
      );
    }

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
    console.error('Error fetching hashtag posts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch hashtag posts' },
      { status: 500 }
    );
  }
}
