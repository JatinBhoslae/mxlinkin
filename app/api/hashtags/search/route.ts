import { searchHashtags, getHashtagAutocomplete } from '@/lib/hashtag-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/hashtags/search - Search for hashtags
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');
    const limit = parseInt(searchParams.get('limit') || '20', 10);

    if (!q || q.length < 1) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
    }

    if (q.length === 1) {
      // For single character, use autocomplete
      const hashtags = await getHashtagAutocomplete(q, limit);
      return NextResponse.json({
        success: true,
        results: hashtags
      });
    }

    const hashtags = await searchHashtags(q, limit);

    return NextResponse.json({
      success: true,
      results: hashtags
    });
  } catch (error) {
    console.error('Error searching hashtags:', error);
    return NextResponse.json(
      { error: 'Failed to search hashtags' },
      { status: 500 }
    );
  }
}
