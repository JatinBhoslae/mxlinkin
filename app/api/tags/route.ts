import { getPopularTags, getTrendingTags } from '@/lib/mention-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/tags - Get popular or trending tags
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'popular'; // 'popular' or 'trending'
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const hoursAgo = parseInt(searchParams.get('hours') || '24', 10);

    const tags = type === 'trending'
      ? await getTrendingTags(hoursAgo, limit)
      : await getPopularTags(limit);

    return NextResponse.json({
      success: true,
      type,
      data: tags
    });
  } catch (error) {
    console.error('Error fetching tags:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tags' },
      { status: 500 }
    );
  }
}
