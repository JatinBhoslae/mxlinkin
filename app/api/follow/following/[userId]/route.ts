import { auth } from '@/lib/api-auth';
import { getFollowing } from '@/lib/follow-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/follow/following/:userId - Get users that a user is following
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;

    const result = await getFollowing(userId, limit, offset);

    return NextResponse.json({
      success: true,
      data: result.following,
      pagination: {
        page,
        limit,
        total: result.total
      }
    });
  } catch (error) {
    console.error('Error fetching following list:', error);
    return NextResponse.json(
      { error: 'Failed to fetch following list' },
      { status: 500 }
    );
  }
}
