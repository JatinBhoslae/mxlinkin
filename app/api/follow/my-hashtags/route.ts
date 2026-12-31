import { auth } from '@/lib/api-auth';
import { getFollowingHashtags } from '@/lib/follow-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/follow/hashtags - Get user's followed hashtags
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;

    const result = await getFollowingHashtags(session.user.id, limit, offset);

    return NextResponse.json({
      success: true,
      data: result.hashtags,
      pagination: {
        page,
        limit,
        total: result.total
      }
    });
  } catch (error) {
    console.error('Error fetching followed hashtags:', error);
    return NextResponse.json(
      { error: 'Failed to fetch followed hashtags' },
      { status: 500 }
    );
  }
}
