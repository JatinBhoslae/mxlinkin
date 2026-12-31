import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/courses/[courseId]/lessons/[lessonId]/progress - mark lesson as complete
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { courseId, lessonId } = await params
    const body = await req.json()
    const { completed, watchedDuration } = body

    // Get enrollment
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: { courseId_userId: { courseId, userId: session.user.id } },
      select: { id: true }
    })

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Not enrolled in course' },
        { status: 403 })
    }

    // Update lesson progress
    const progress = await prisma.lessonProgress.update({
      where: {
        lessonId_enrollmentId: {
          lessonId,
          enrollmentId: enrollment.id
        }
      },

      data: {
        completed: completed !== undefined ? completed : undefined,
        watchedDuration: watchedDuration !== undefined ? watchedDuration : undefined
      },
      select: {
        id: true,
        completed: true,
        completedAt: true,
        watchedDuration: true
      }
    })

    // Check if all lessons completed
    if (completed) {
      const totalLessons = await prisma.lesson.count({ where: { courseId } })
      const completedLessons = await prisma.lessonProgress.count({
        where: { enrollment: { courseId }, completed: true }
      })

      if (totalLessons === completedLessons) {
        // Mark enrollment as completed
        await prisma.courseEnrollment.update({
          where: { id: enrollment.id },
          data: { completedAt: new Date() }
        });
      }
    }

    return NextResponse.json(progress);
  } catch (error) {
    console.error('Progress update error:', error);
    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    );
  }
}
