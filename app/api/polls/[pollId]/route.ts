/**
 * Poll Details API Route
 * GET /api/polls/[pollId] - Get poll
 * DELETE /api/polls/[pollId] - Delete poll
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { getPollById, deletePoll } from '@/lib/poll-service';
import { prisma } from '@/lib/db';

interface RouteParams {
  params: Promise<{
    pollId: string;
  }>;
}

/**
 * GET /api/polls/[pollId]
 * Get poll details
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { pollId } = await params;

    const poll = await getPollById(pollId);

    if (!poll) {
      return NextResponse.json({ error: 'Poll not found' }, { status: 404 });
    }

    return NextResponse.json({ poll });
  } catch (error: any) {
    console.error('Error fetching poll:', error);
    return NextResponse.json(
      { error: 'Failed to fetch poll' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/polls/[pollId]
 * Delete poll (only by post author)
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { pollId } = await params;

    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        post: {
          select: { authorId: true },
        },
      },
    });

    if (!poll) {
      return NextResponse.json({ error: 'Poll not found' }, { status: 404 });
    }

    if (poll.post.authorId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    await deletePoll(pollId);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting poll:', error);
    return NextResponse.json(
      { error: 'Failed to delete poll' },
      { status: 500 }
    );
  }
}
