import { NextRequest, NextResponse } from 'next/server';
import { getFollowers } from '@/lib/follow-service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const offset = (page - 1) * limit;

  const result = await getFollowers(userId, limit, offset);

  return NextResponse.json(
    result.followers.map((follower) => ({
      id: `${userId}:${follower.id}`,
      followerId: follower.id,
      targetId: userId,
      targetType: 'user',
      targetName: follower.name,
      targetAvatar: follower.image,
      createdAt: follower.followedAt,
    }))
  );
}
