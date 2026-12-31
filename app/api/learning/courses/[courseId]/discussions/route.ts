// Course Discussions Forum - Create and list discussion threads
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createDiscussionSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1)
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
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
    const { title, content } = createDiscussionSchema.parse(body);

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
        { error: 'Must be enrolled in course to create discussions' },
        { status: 403 });
    }

    const discussion = await prisma.courseDiscussion.create({
      data: {
        courseId,
        userId: session.user.id,
        title,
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
            replies: true,
            votes: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      discussion
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating course discussion:', error);
    return NextResponse.json(
        { error: 'Failed to create discussion' },
        { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId } = await params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);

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

    const skip = (page - 1) * limit;

    const [discussions, total] = await Promise.all([
      prisma.courseDiscussion.findMany({
        where: { courseId },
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
        },
        orderBy: [
          { isPinned: 'desc' }
        ],
        skip,
        take: limit
      }),
      prisma.courseDiscussion.count({ where: { courseId } })
    ]);

    return NextResponse.json({ 
      success: true,
      discussions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error fetching course discussions:', error);
    return NextResponse.json(
        { error: 'Failed to fetch discussions' },
        { status: 500 });
  }
}
