// Get All Saved Posts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
  const skip = (page - 1) * limit;

  const savedPosts = await prisma.savedPost.findMany({
    where: { userId: session.user.id },

    orderBy: { savedAt: 'desc' },
    skip,
    include: {
      post: {
        include: {
          author: {
            include: {
              profile: {
                select: {
                  headline: true,
                  photoUrl: true
                }
              }
            }
          },
          reactions: {
            select: {
              type: true,
              userId: true
            }
          },
          _count: {
            select: {
              comments: true,
              shares: true
            }
          }
        }
      }
    }
  });

  const total = await prisma.savedPost.count({
    where: { userId: session.user.id }
  });

  return NextResponse.json({
    posts: savedPosts.map((sp: typeof savedPosts[0]) => sp.post),
    total,
    page,
    limit,
    hasMore: skip + savedPosts.length < total
  });
}
