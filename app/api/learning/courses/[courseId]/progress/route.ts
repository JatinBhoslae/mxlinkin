import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/learning/courses/[courseId]/progress - compatibility alias for Flutter provider
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { courseId } = await params;

    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId: session.user.id
        }
      },
      select: {
        id: true,
        enrolledAt: true,
        completedAt: true
      }
    });

    if (!enrollment) {
      return NextResponse.json({
        enrolled: false,
        progress: 0,
        completedLessons: 0,
        totalLessons: 0,
        lessons: []
      });
    }

    const lessons = await prisma.lesson.findMany({
      where: { courseId },
      select: {
        id: true,
        title: true,
        duration: true,
        progress: {
          where: { enrollmentId: enrollment.id },
          select: {
            completed: true,
            completedAt: true,
            watchedDuration: true
          }
        }
      },
      orderBy: { order: 'asc' }
    });

    const lessonProgress = lessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      duration: lesson.duration,
      completed: lesson.progress[0]?.completed ?? false,
      completedAt: lesson.progress[0]?.completedAt ?? null,
      watchedDuration: lesson.progress[0]?.watchedDuration ?? 0,
    }));

    const totalLessons = lessonProgress.length;
    const completedLessons = lessonProgress.filter((lesson) => lesson.completed).length;
    const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    return NextResponse.json({
      enrolled: true,
      enrollmentId: enrollment.id,
      enrolledAt: enrollment.enrolledAt,
      completedAt: enrollment.completedAt,
      progress,
      completedLessons,
      totalLessons,
      lessons: lessonProgress
    });
  } catch (error) {
    console.error('Course progress fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch course progress' },
      { status: 500 }
    );
  }
}
