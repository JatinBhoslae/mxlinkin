// Feed Polls - Create and Vote
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id

    const body = await req.json();
    const postId = typeof body.postId === 'string' ? body.postId : null;
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const options = Array.isArray(body.options)
      ? body.options
          .filter((option: unknown): option is string => typeof option === 'string')
          .map((option: string) => option.trim())
      : [];
    const duration = body.duration;
    const allowedVisibilities = ['PUBLIC', 'CONNECTIONS', 'PRIVATE'] as const;
    const visibility = allowedVisibilities.includes(body.visibility)
      ? body.visibility
      : 'PUBLIC';

    if (
      !question ||
      options.length < 2 ||
      options.length > 10 ||
      options.some((option: string) => !option)
    ) {
      return NextResponse.json(
        { error: 'A question and 2 to 10 non-empty options are required' },
        { status: 400 }
      );
    }

    if (
      duration !== undefined &&
      duration !== null &&
      (!Number.isInteger(duration) || duration < 1 || duration > 365)
    ) {
      return NextResponse.json(
        { error: 'Poll duration must be between 1 and 365 days' },
        { status: 400 }
      );
    }

    if (postId) {
      const post = await prisma.post.findFirst({
        where: { id: postId, authorId: userId },
        select: { id: true },
      });

      if (!post) {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      }
    }

    const endsAt = duration
      ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000)
      : null;

    const poll = await prisma.$transaction(async (transaction) => {
      const pollPostId =
        postId ||
        (
          await transaction.post.create({
            data: {
              author: { connect: { id: userId } },
              content: question,
              visibility,
            },
            select: { id: true },
          })
        ).id;

      return transaction.poll.create({
        data: {
          postId: pollPostId,
          question,
          duration: duration ?? null,
          endsAt,
          options: {
            create: options.map((optionText: string) => ({ optionText })),
          },
        },
        include: { options: true },
      });
    });

    return NextResponse.json(poll, { status: 201 });
  } catch (error) {
    console.error('Create feed poll error:', error);
    return NextResponse.json(
      { error: 'Failed to create poll' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const postId = searchParams.get('postId');

  if (!postId) {
    return NextResponse.json(
        { error: 'Post ID required' },
        { status: 400 });
  }

  const poll = await prisma.poll.findUnique({
    where: { postId },
    include: {
      options: {
      }
    }
  });

  if (!poll) {
    return NextResponse.json(
        { error: 'Poll not found' },
        { status: 404 });
  }

  return NextResponse.json(poll);
}
