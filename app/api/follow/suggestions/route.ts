import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/follow/suggestions - compatibility endpoint for Flutter follow suggestions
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
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 50);

    const following = await prisma.follow.findMany({
      where: { followerId: session.user.id },
      select: { followeeId: true }
    });

    const followingIds = following.map((f) => f.followeeId);

    const candidates = await prisma.user.findMany({
      where: {
        id: {
          notIn: [session.user.id, ...followingIds]
        }
      },
      select: {
        id: true,
        name: true,
        image: true,
        profile: {
          select: {
            headline: true
          }
        },
        _count: {
          select: {
            followers: true
          }
        }
      },
      orderBy: {
        followers: {
          _count: 'desc'
        }
      },
      take: limit
    });

    const suggestions = candidates.map((user) => ({
      id: user.id,
      name: user.name || 'LinkedIn Member',
      entityType: 'user',
      headline: user.profile?.headline ?? null,
      avatar: user.image ?? null,
      mutualCount: 0,
      isFollowing: false,
      followersCount: user._count.followers,
    }));

    return NextResponse.json(suggestions);
  } catch (error) {
    console.error('Error fetching follow suggestions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch follow suggestions' },
      { status: 500 }
    );
  }
}
