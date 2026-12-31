import { auth } from '@/lib/api-auth';
import { searchUsersForMention } from '@/lib/mention-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/users/search-for-mention - Search users for @mention autocomplete
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');
    const limit = parseInt(searchParams.get('limit') || '10', 10);

    if (!q || q.length < 1) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    const users = await searchUsersForMention(q, limit, session.user.id);

    return NextResponse.json({
      success: true,
      results: users
    });
  } catch (error) {
    console.error('Error searching users for mention:', error);
    return NextResponse.json(
      { error: 'Failed to search users' },
      { status: 500 }
    );
  }
}
