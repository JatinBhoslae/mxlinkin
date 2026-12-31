/**
 * Poll Results API Route
 * GET /api/polls/[pollId]/results - Get poll results
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { getPollResults } from '@/lib/poll-service';

interface RouteParams {
  params: Promise<{
    pollId: string;
  }>;
}

/**
 * GET /api/polls/[pollId]/results
 * Get poll results with vote breakdown
 */
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { pollId } = await params;

    const results = await getPollResults(pollId, session?.user?.id);

    return NextResponse.json({ results });
  } catch (error: any) {
    console.error('Error fetching poll results:', error);
    return NextResponse.json(
      { error: 'Failed to fetch poll results' },
      { status: 500 }
    );
  }
}
