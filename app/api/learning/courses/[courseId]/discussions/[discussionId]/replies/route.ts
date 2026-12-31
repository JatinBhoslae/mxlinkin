// Course Discussion Replies
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createReplySchema = z.object({
  content: z.string().min(1)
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
    const { courseId, discussionId } = await params;
    const body = await req.json();
    const { content } = createReplySchema.parse(body);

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
        { error: 'Must be enrolled in course to reply to discussions' },
        { status: 403 });
    }

    // Verify discussion exists
    const discussion = await prisma.courseDiscussion.findUnique({
      where: { id: discussionId },
      select: { id: true }
    });

    if (!discussion) {
      return NextResponse.json(
        { error: 'Discussion not found' },
        { status: 404 });
    }

    const reply = await prisma.discussionReply.create({
      data: {
        discussionId,
        userId: session.user.id,
        content
      },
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
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues },
        { status: 400 });
    }
    console.error('Error creating discussion reply:', error);
    return NextResponse.json(
        { error: 'Failed to create reply' },
        { status: 500 });
  }
}
