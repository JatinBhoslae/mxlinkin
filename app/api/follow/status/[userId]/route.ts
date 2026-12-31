import { auth } from '@/lib/api-auth';
import { followUser, unfollowUser, isFollowing, getFollowers, getFollowing, getFollowStats } from '@/lib/follow-service';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/follow/status/:userId - Check if current user follows target user
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const isCurrentlyFollowing = await isFollowing(session.user.id, userId);
    const [stats, followers, following] = await Promise.all([
      getFollowStats(userId),
      getFollowers(userId, 5),
      getFollowing(userId, 5)
    ]);

    return NextResponse.json({
      success: true,
      data: {
        isFollowing: isCurrentlyFollowing,
        followersCount: stats.followersCount,
        followingCount: stats.followingCount,
        recentFollowers: followers.followers,
        recentFollowing: following.following
      }
    });
  } catch (error) {
    console.error('Error fetching follow status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch follow status' },
      { status: 500 }
    );
  }
}
