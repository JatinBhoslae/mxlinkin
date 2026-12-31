import { auth } from '@/lib/api-auth';
import { getFollowers, getFollowing } from '@/lib/follow-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/follow/followers/:userId - Get followers of a user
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

    const result = await getFollowers(userId, limit, offset);

    return NextResponse.json({
      success: true,
      data: result.followers,
      pagination: {
        page,
        limit,
        total: result.total
      }
    });
  } catch (error) {
    console.error('Error fetching followers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch followers' },
      { status: 500 }
    );
  }
}
