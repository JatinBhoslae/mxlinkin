import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/learning/enrollments/[enrollmentId]/progress - mark lesson as complete
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ enrollmentId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { enrollmentId } = await params
    const body = await req.json()
    const { lessonId, watchedDuration } = body

    if (!lessonId) {
      return NextResponse.json(
        { error: 'Lesson ID is required' },
        { status: 400 })
    }

    // Verify enrollment ownership
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: { id: enrollmentId },
      select: { userId: true, courseId: true }
    })

    if (!enrollment || enrollment.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Create or update lesson progress
    const progress = await prisma.lessonProgress.upsert({
      where: {
        lessonId_enrollmentId: {
          lessonId,
          enrollmentId
        }
      },
      update: {
        completed: true,
        completedAt: new Date(),
        watchedDuration: watchedDuration || undefined
      },
      create: {
        lessonId,
        enrollmentId,
        completed: true,
        completedAt: new Date(),
        watchedDuration
      }
    })

    // Calculate overall progress for the enrollment
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { courseId: true }
    })

    if (lesson) {
      // Count total lessons in the course
      const totalLessons = await prisma.lesson.count({
        where: { courseId: lesson.courseId }
      })

      // Count completed lessons
      const completedLessons = await prisma.lessonProgress.count({
        where: {
          enrollment: { courseId: lesson.courseId, userId: session.user.id },
          completed: true
        }
      })

      const overallProgress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0

      // Update enrollment progress and generate certificate if completed
      const updatedEnrollment = await prisma.courseEnrollment.update({
        where: { id: enrollmentId },
        data: {
          completedAt: overallProgress === 100 ? new Date() : null
        },
        include: {
          certificate: true,
          course: {
            select: {
              id: true,
              title: true
            }
          }
        }
      });

      // Generate certificate if course just completed and no certificate exists
      if (overallProgress === 100 && !updatedEnrollment.certificate) {
        const certificateNumber = `CERT-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`
        
        await prisma.certificate.create({
          data: {
            enrollmentId,
            certificateNumber,
            verificationUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'https://mxlinkin.com'}/certificates/verify/${certificateNumber}`
          }
        })

        // Create notification
        await prisma.notification.create({
          data: {
            userId: session.user.id,
            type: 'COURSE_COMPLETED',
            data: {
              courseId: updatedEnrollment.course.id,
              courseTitle: updatedEnrollment.course.title,
              certificateNumber
            }
          }
        })
      }
    }

    return NextResponse.json(progress)
  } catch (error) {
    console.error('Progress update error:', error)
    return NextResponse.json(
        { error: 'Failed to update progress' },
        { status: 500 })
  }
}

// GET /api/learning/enrollments/[enrollmentId]/progress - get enrollment progress
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ enrollmentId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { enrollmentId } = await params

    // Verify enrollment ownership,
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: { id: enrollmentId },
      select: { userId: true, courseId: true }
    })

    if (!enrollment || enrollment.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Get all lessons and their completion status
    const lessons = await prisma.lesson.findMany({
      where: { courseId: enrollment.courseId },

      select: {
        id: true,
        title: true,
        duration: true,
        progress: {
          where: { enrollmentId },
          select: {
            completed: true,
            completedAt: true,
            watchedDuration: true
          }
        }
      },

      orderBy: { createdAt: 'asc' }
    })

    const completionData = {
      lessons: lessons.map(l => ({
        id: l.id,
        title: l.title,
        duration: l.duration,
        completed: l.progress.length > 0 && l.progress[0].completed,
        completedAt: l.progress.length > 0 ? l.progress[0].completedAt : null
      }))
    }

    // Get current enrollment info
    const enrollmentInfo = await prisma.courseEnrollment.findUnique({
      where: { id: enrollmentId },
      select: {
        enrolledAt: true
      }
    })

    return NextResponse.json({
      ...completionData,
      enrollment: enrollmentInfo
    })
  } catch (error) {
    console.error('Progress fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch progress' },
        { status: 500 })
  }
}
