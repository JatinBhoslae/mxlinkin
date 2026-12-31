// Course Notes with Timestamps
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createNoteSchema = z.object({
  lessonId: z.string().optional(),
  content: z.string().min(1),
  timestamp: z.number().min(0).optional()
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
    const { lessonId, content, timestamp } = createNoteSchema.parse(body);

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
        { error: 'Must be enrolled in course to create notes' },
        { status: 403 });
    }

    const note = await prisma.courseNote.create({
      data: {
        courseId,
        lessonId,
        userId: session.user.id,
        content,
        timestamp
      },
      include: {
        lesson: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      note
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating course note:', error);
    return NextResponse.json(
        { error: 'Failed to create note' },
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
    const lessonId = searchParams.get('lessonId');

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
        { error: 'Must be enrolled in course to view notes' },
        { status: 403 });
    }

    const where: any = {
      courseId,
      userId: session.user.id
    };

    if (lessonId) {
      where.lessonId = lessonId;
    }

    const notes = await prisma.courseNote.findMany({
      where,
      include: {
        lesson: {
          select: {
            id: true,
            title: true
          }
        }
      },

      orderBy: [
        { lessonId: 'asc' }
      ]
    });

    return NextResponse.json({ 
      success: true, 
      notes 
    });
  } catch (error) {
    console.error('Error fetching course notes:', error);
    return NextResponse.json(
        { error: 'Failed to fetch notes' },
        { status: 500 });
  }
}

