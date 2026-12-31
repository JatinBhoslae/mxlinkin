import { auth } from '@/lib/api-auth';
import { getUserActivityFeed, getNetworkActivityFeed, getHashtagActivityFeed } from '@/lib/activity-feed-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/activity-feed - Get activity feed for user
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const tab = searchParams.get('tab') || 'network'; // 'network', 'personal', or 'hashtag'
    const hashtag = searchParams.get('hashtag');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = 20;
    const offset = (page - 1) * limit;

    let activities;

    if (tab === 'personal') {
      activities = await getUserActivityFeed(session.user.id, limit, offset);
    } else if (tab === 'hashtag' && hashtag) {
      activities = await getHashtagActivityFeed(hashtag, limit, offset);
    } else {
      // Default to network feed
      activities = await getNetworkActivityFeed(session.user.id, limit, offset);
    }

    return NextResponse.json({
      success: true,
      data: activities,
      pagination: {
        page,
        limit,
        total: activities.length
      }
    });
  } catch (error) {
    console.error('Error fetching activity feed:', error);
    return NextResponse.json(
      { error: 'Failed to fetch activity feed' },
      { status: 500 }
    );
  }
}
