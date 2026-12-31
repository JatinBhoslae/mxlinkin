// Poll Vote
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ pollId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { pollId } = await params;
  const { optionId } = await req.json();

  if (!optionId) {
    return NextResponse.json(
        { error: 'Option ID required' },
        { status: 400 });
  }

  // Check if poll exists and is still active
  const poll = await prisma.poll.findUnique({
    where: { id: pollId }
  });

  if (!poll) {
    return NextResponse.json(
        { error: 'Poll not found' },
        { status: 404 });
  }

  if (poll.endsAt && poll.endsAt < new Date()) {
    return NextResponse.json(
        { error: 'Poll has ended' },
        { status: 400 });
  }

  // Check if user already voted
  const existingVote = await prisma.pollVote.findFirst({
    where: {
      pollId,
      userId: session.user.id
    }
  });

  if (existingVote) {
    // Update vote (change option)
    if (existingVote.optionId !== optionId) {
      // Decrement old option
      await prisma.pollOption.update({
        where: { id: existingVote.optionId },
        data: { voteCount: { decrement: 1 } }
      });

      // Increment new option
      await prisma.pollOption.update({
        where: { id: optionId },
        data: { voteCount: { increment: 1 } }
      });

      // Update vote
      await prisma.pollVote.update({
        where: { id: existingVote.id },
        data: { optionId }
      });
    }

    return NextResponse.json({ success: true, changed: existingVote.optionId !== optionId });
  }

  // Create new vote
  await prisma.pollVote.create({
    data: {
      id: crypto.randomUUID(),
      pollId,
      optionId,
      userId: session.user.id
    }
  });

  // Increment vote count
  await prisma.pollOption.update({
    where: { id: optionId },
    data: { voteCount: { increment: 1 } }
  });

  return NextResponse.json({ success: true });
}

// Get user's vote
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ pollId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
    }

    const { pollId } = await params;

    const vote = await prisma.pollVote.findFirst({
      where: {
        pollId,
        userId: session.user.id
      }
    });

    return NextResponse.json(vote);
  } catch (error) {
    console.error('Error fetching vote:', error);
    return NextResponse.json(
      { error: 'Failed to fetch vote' },
      { status: 500 }
    );
  }
}
