// Discussion Voting - Upvote/Downvote discussions and replies
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const voteSchema = z.object({
  voteType: z.number().refine(val => val === 1 || val === -1, {
    message: 'voteType must be 1 (upvote) or -1 (downvote)'
  }),
  targetType: z.enum(['discussion', 'reply']),
  targetId: z.string()
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; discussionId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId } = await params;
    const body = await req.json();
    const { voteType, targetType, targetId } = voteSchema.parse(body);

    // Verify course enrollment
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          userId: session.user.id,
          courseId
        }
      }
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Must be enrolled in course to vote' },
        { status: 403 });
    }

    // Check if user already voted
    const existingVote = await prisma.discussionVote.findFirst({
      where: {
        userId: session.user.id,
        ...(targetType === 'discussion' 
          ? { discussionId: targetId }
          : { replyId: targetId })
      }
    });

    if (existingVote) {
      // Update existing vote
      if (existingVote.voteType === voteType) {
        // Remove vote if clicking same type again
        await prisma.discussionVote.delete({
          where: { id: existingVote.id }
        });

        return NextResponse.json({ 
          success: true, 
          action: 'removed',
          message: 'Vote removed' 
        });
      } else {
        // Change vote type
        const vote = await prisma.discussionVote.update({
          where: { id: existingVote.id },
          data: { voteType }
        });

        return NextResponse.json({ 
          success: true, 
          action: 'updated',
          vote 
        });
      }
    } else {
      // Create new vote
      const vote = await prisma.discussionVote.create({
        data: {
          userId: session.user.id,
          voteType,
          ...(targetType === 'discussion' 
            ? { discussionId: targetId }
            : { replyId: targetId })
        }
      });

      // Update upvotes count on target
      if (targetType === 'discussion') {
        await prisma.courseDiscussion.update({
          where: { id: targetId },
          data: {
            upvotes: {
            }
          }
        });
      } else {
        await prisma.discussionReply.update({
          where: { id: targetId },
          data: {
            upvotes: {
            }
          }
        });
      }

      return NextResponse.json({ 
        success: true, 
        action: 'created',
        vote
      }, { status: 201 });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error voting on discussion:', error);
    return NextResponse.json(
        { error: 'Failed to vote' },
        { status: 500 });
  }
}
