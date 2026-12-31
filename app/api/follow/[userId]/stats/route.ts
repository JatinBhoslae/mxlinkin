import { NextRequest, NextResponse } from 'next/server';
import { getFollowStats } from '@/lib/follow-service';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const { userId } = await params;
  const stats = await getFollowStats(userId);

  return NextResponse.json({
    followers: stats.followersCount,
    following: stats.followingCount,
    companyFollows: 0,
    hashtagFollows: 0,
  });
}
