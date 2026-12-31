/**
 * Poll Vote API Route
 * POST /api/polls/[pollId]/vote - Submit vote
 * DELETE /api/polls/[pollId]/vote - Remove vote
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { votePoll, removeVote, getPollResults } from '@/lib/poll-service';

interface RouteParams {
  params: Promise<{
    pollId: string;
  }>;
}

/**
 * POST /api/polls/[pollId]/vote
 * Vote on a poll
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { pollId } = await params;
    const body = await req.json();
    const { optionId } = body;

    if (!optionId) {
      return NextResponse.json(
        { error: 'Option ID is required' },
        { status: 400 }
      );
    }

    await votePoll(pollId, optionId, session.user.id);

    // Return updated results
    const results = await getPollResults(pollId, session.user.id);

    return NextResponse.json({ results });
  } catch (error: any) {
    console.error('Error voting on poll:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to vote' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/polls/[pollId]/vote
 * Remove vote from poll
 */
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { pollId } = await params;

    await removeVote(pollId, session.user.id);

    // Return updated results
    const results = await getPollResults(pollId, session.user.id);

    return NextResponse.json({ results });
  } catch (error: any) {
    console.error('Error removing vote:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to remove vote' },
      { status: 500 }
    );
  }
}
