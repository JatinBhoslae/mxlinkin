import { auth } from '@/lib/api-auth';
import { createMentionsFromText, getMentionsForUser } from '@/lib/mention-service';
import { NextRequest, NextResponse } from 'next/server';

// POST /api/mentions - Create mentions in post/comment (handled automatically in post/comment creation)
// GET /api/mentions - Get mentions for the current user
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

    const result = await getMentionsForUser(session.user.id, limit, offset);

    return NextResponse.json({
      success: true,
      data: result.mentions,
      pagination: {
        page,
        limit,
        total: result.total
      }
    });
  } catch (error) {
    console.error('Error fetching mentions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch mentions' },
      { status: 500 }
    );
  }
}
