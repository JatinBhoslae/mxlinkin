import { getTrendingHashtags, getTrendingTopics } from '@/lib/hashtag-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/hashtags/trending - Get trending hashtags and topics
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') || 'hashtags'; // 'hashtags' or 'topics'
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = (page - 1) * limit;

    if (type === 'topics') {
      const result = await getTrendingTopics(limit, offset);
      return NextResponse.json({
        success: true,
        type,
        data: result.topics,
        pagination: {
          page,
          limit,
          total: result.total
        }
      });
    } else {
      const result = await getTrendingHashtags(limit, offset);
      return NextResponse.json({
        success: true,
        type,
        data: result.hashtags,
        pagination: {
          page,
          limit,
          total: result.total
        }
      });
    }
  } catch (error) {
    console.error('Error fetching trending:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trending data' },
      { status: 500 }
    );
  }
}
