// Individual Discussion Reply - Update, Delete
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateReplySchema = z.object({
  content: z.string().min(1)
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; discussionId: string; replyId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { replyId } = await params;
    const body = await req.json();
    const { content } = updateReplySchema.parse(body);

    // Check ownership
    const existingReply = await prisma.discussionReply.findUnique({
      where: { id: replyId },
      select: { userId: true }
    });

    if (!existingReply) {
      return NextResponse.json(
        { error: 'Reply not found' },
        { status: 404 });
    }

    if (existingReply.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    const reply = await prisma.discussionReply.update({
      where: { id: replyId },
      data: { content },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        _count: {
          select: {
            votes: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      reply 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating discussion reply:', error);
    return NextResponse.json(
        { error: 'Failed to update reply' },
        { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; discussionId: string; replyId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId, replyId } = await params;

    // Check ownership or instructor status
    const [reply, discussion] = await Promise.all([
      prisma.discussionReply.findUnique({
        where: { id: replyId },
        select: { 
          userId: true,
          discussion: {
            select: {
              courseId: true
            }
          }
        }
      }),
      prisma.courseDiscussion.findFirst({
        where: { 
          replies: {
            some: {
              id: replyId
            }
          }
        },
        include: {
          course: {
            select: {
              instructorId: true
            }
          }
        }
      })
    ]);

    if (!reply) {
      return NextResponse.json(
        { error: 'Reply not found' },
        { status: 404 });
    }

    // Only owner or course instructor can delete
    if (reply.userId !== session.user.id && discussion?.course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.discussionReply.delete({
      where: { id: replyId }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Reply deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting discussion reply:', error);
    return NextResponse.json(
        { error: 'Failed to delete reply' },
        { status: 500 });
  }
}
