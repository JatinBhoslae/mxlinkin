/**
 * Polls API Routes
 * POST /api/polls - Create poll
 * GET /api/polls/trending - Get trending polls
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { createPoll, getTrendingPolls } from '@/lib/poll-service';
import { prisma } from '@/lib/db';

/**
 * POST /api/polls
 * Create a new poll
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { postId, question, options, duration } = body;

    if (!postId || !question || !Array.isArray(options)) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify post exists and user is author
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true },
    });

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (post.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const poll = await createPoll({
      postId,
      question,
      options,
      duration,
    });

    return NextResponse.json({ poll });
  } catch (error: any) {
    console.error('Error creating poll:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create poll' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/polls/trending
 * Get trending polls
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '10');

    const polls = await getTrendingPolls(Math.min(limit, 50));

    return NextResponse.json({ polls });
  } catch (error: any) {
    console.error('Error fetching trending polls:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trending polls' },
      { status: 500 }
    );
  }
}
