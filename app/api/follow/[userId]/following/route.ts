import { NextRequest, NextResponse } from 'next/server';
import { getFollowing } from '@/lib/follow-service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const offset = (page - 1) * limit;

  const result = await getFollowing(userId, limit, offset);

  return NextResponse.json(
    result.following.map((followee) => ({
      id: `${userId}:${followee.id}`,
      followerId: userId,
      targetId: followee.id,
      targetType: 'user',
      targetName: followee.name,
      targetAvatar: followee.image,
      createdAt: followee.followedAt,
    }))
  );
}
