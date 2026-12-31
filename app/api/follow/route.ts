import { auth } from '@/lib/api-auth';
import { followUser, unfollowUser, getFollowers, getFollowing } from '@/lib/follow-service';
import { NextRequest, NextResponse } from 'next/server';

// POST /api/follow - Follow a user
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const userId = body.userId || body.targetId;
    const targetType = body.targetType;

    if (!userId || (targetType && targetType !== 'user')) {
      return NextResponse.json(
        { error: 'Missing user target or unsupported targetType' },
        { status: 400 }
      );
    }

    const follow = await followUser(session.user.id, userId);

    if (!follow) {
      return NextResponse.json(
        { error: 'Cannot follow this user (self-follow or already following)' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: follow
    });
  } catch (error) {
    console.error('Error following user:', error);
    return NextResponse.json(
      { error: 'Failed to follow user' },
      { status: 500 }
    );
  }
}

// DELETE /api/follow - Unfollow a user
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const userId = body.userId || body.targetId;
    const targetType = body.targetType;

    if (!userId || (targetType && targetType !== 'user')) {
      return NextResponse.json(
        { error: 'Missing user target or unsupported targetType' },
        { status: 400 }
      );
    }

    const success = await unfollowUser(session.user.id, userId);

    if (!success) {
      return NextResponse.json(
        { error: 'Not following this user' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Unfollowed successfully'
    });
  } catch (error) {
    console.error('Error unfollowing user:', error);
    return NextResponse.json(
      { error: 'Failed to unfollow user' },
      { status: 500 }
    );
  }
}
