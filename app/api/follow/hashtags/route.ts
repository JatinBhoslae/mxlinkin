import { auth } from '@/lib/api-auth';
import { followHashtag, unfollowHashtag } from '@/lib/follow-service';
import { NextRequest, NextResponse } from 'next/server';

// POST /api/follow/hashtags - Follow a hashtag
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { hashtag } = body;

    if (!hashtag || typeof hashtag !== 'string') {
      return NextResponse.json(
        { error: 'Valid hashtag is required' },
        { status: 400 }
      );
    }

    const result = await followHashtag(session.user.id, hashtag);

    if (!result) {
      return NextResponse.json(
        { error: 'Failed to follow hashtag' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error following hashtag:', error);
    return NextResponse.json(
      { error: 'Failed to follow hashtag' },
      { status: 500 }
    );
  }
}

// DELETE /api/follow/hashtags - Unfollow a hashtag
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { hashtag } = body;

    if (!hashtag || typeof hashtag !== 'string') {
      return NextResponse.json(
        { error: 'Valid hashtag is required' },
        { status: 400 }
      );
    }

    const success = await unfollowHashtag(session.user.id, hashtag);

    if (!success) {
      return NextResponse.json(
        { error: 'Hashtag not found or not following' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Unfollowed hashtag successfully'
    });
  } catch (error) {
    console.error('Error unfollowing hashtag:', error);
    return NextResponse.json(
      { error: 'Failed to unfollow hashtag' },
      { status: 500 }
    );
  }
}
