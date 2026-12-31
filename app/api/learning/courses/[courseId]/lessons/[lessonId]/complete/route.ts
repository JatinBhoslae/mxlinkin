import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseId, lessonId } = await params;

    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId: session.user.id,
        },
      },
    });

    if (!enrollment) {
      return NextResponse.json({ error: 'Must be enrolled in course' }, { status: 403 });
    }

    const lesson = await prisma.lesson.findFirst({ where: { id: lessonId, courseId }, select: { id: true } });
    if (!lesson) {
      return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
    }

    const progress = await prisma.lessonProgress.upsert({
      where: {
        lessonId_enrollmentId: {
          lessonId,
          enrollmentId: enrollment.id,
        },
      },
      update: {
        completed: true,
        completedAt: new Date(),
      },
      create: {
        lessonId,
        enrollmentId: enrollment.id,
        completed: true,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      progress,
    });
  } catch (error) {
    console.error('Error completing lesson:', error);
    return NextResponse.json({ error: 'Failed to complete lesson' }, { status: 500 });
  }
}
