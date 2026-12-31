// Course Discussion Details - Get, Update, Delete, Pin discussion
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateDiscussionSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1).optional(),
  isPinned: z.boolean().optional()
});

export async function GET(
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
        { error: 'Must be enrolled in course to view discussions' },
        { status: 403 });
    }

    const discussion = await prisma.courseDiscussion.findUnique({
      where: { id: discussionId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        replies: {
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
          },
          orderBy: {
            createdAt: 'asc'
          }
        },
        votes: {
          where: {
            userId: session.user.id
          }
        },
        _count: {
          select: {
            replies: true,
            votes: true
          }
        }
      }
    });

    if (!discussion) {
      return NextResponse.json(
        { error: 'Discussion not found' },
        { status: 404 });
    }

    return NextResponse.json({ 
      success: true, 
      discussion 
    });
  } catch (error) {
    console.error('Error fetching course discussion:', error);
    return NextResponse.json(
        { error: 'Failed to fetch discussion' },
        { status: 500 });
  }
}

export async function PATCH(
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
    const data = updateDiscussionSchema.parse(body);

    // Check ownership or instructor status for pinning
    const [discussion, course] = await Promise.all([
      prisma.courseDiscussion.findUnique({
        where: { id: discussionId },
        select: { userId: true }
      }),
      prisma.course.findUnique({
        where: { id: courseId },
        select: { instructorId: true }
      })
    ]);

    if (!discussion) {
      return NextResponse.json(
        { error: 'Discussion not found' },
        { status: 404 });
    }

    // Only owner can update content
    if (data.title || data.content) {
      if (discussion.userId !== session.user.id) {
        return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
      }
    }

    // Only instructor can pin/unpin
    if (data.isPinned !== undefined) {
      if (course?.instructorId !== session.user.id) {
        return NextResponse.json(
        { error: 'Only instructor can pin/unpin discussions' },
        { status: 403 });
      }
    }

    const updatedDiscussion = await prisma.courseDiscussion.update({
      where: { id: discussionId },
      data,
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
            replies: true,
            votes: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      discussion: updatedDiscussion 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating course discussion:', error);
    return NextResponse.json(
        { error: 'Failed to update discussion' },
        { status: 500 });
  }
}

export async function DELETE(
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

    // Check ownership or instructor status
    const [discussion, course] = await Promise.all([
      prisma.courseDiscussion.findUnique({
        where: { id: discussionId },
        select: { userId: true }
      }),
      prisma.course.findUnique({
        where: { id: courseId },
        select: { instructorId: true }
      })
    ]);
    if (!discussion) {
      return NextResponse.json(
        { error: 'Discussion not found' },
        { status: 404 });
    }

    // Only owner or instructor can delete
    if (discussion.userId !== session.user.id && course?.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.courseDiscussion.delete({
      where: { id: discussionId }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Discussion deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting course discussion:', error);
    return NextResponse.json(
        { error: 'Failed to delete discussion' },
        { status: 500 });
  }
}
