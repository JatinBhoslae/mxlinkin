import { getHashtagGrowthMetrics } from '@/lib/hashtag-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/hashtags/[name]/analytics - Get hashtag analytics and growth metrics
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;
    const metrics = await getHashtagGrowthMetrics(name);

    if (!metrics) {
      return NextResponse.json(
        { error: 'Hashtag metrics not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    console.error('Error fetching hashtag analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch hashtag analytics' },
      { status: 500 }
    );
  }
}
