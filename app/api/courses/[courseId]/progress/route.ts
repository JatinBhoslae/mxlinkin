import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { courseId } = await params

    const enrollment = await prisma.courseEnrollment.findFirst({
      where: {
        userId: session.user.id,
        courseId
      },

      include: {
        course: {
          select: {
            lessons: {
              orderBy: { order: 'asc' },
              select: { id: true }
            }
          }
        }
      }
    });

    if (!enrollment) {
      return NextResponse.json({
        progress: {
          courseId,
          progress: 0,
          completedLessons: [],
          currentLesson: null
        }
      })
    }

    const completedLessons = await prisma.lessonProgress.findMany({
      where: {
        enrollment: {
          userId: session.user.id,
          courseId
        },
        completed: true
      },
      select: { lessonId: true }
    })

    const totalLessons = enrollment.course.lessons.length
    const completedCount = completedLessons.length
    const progress = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0

    const completedIds = completedLessons.map((c) => c.lessonId)
    const currentLesson =
      enrollment.course.lessons.find((l) => !completedIds.includes(l.id))?.id ||
      enrollment.course.lessons[0]?.id

    return NextResponse.json({
      progress: {
        courseId,
        progress,
        completedLessons: completedIds,
        currentLesson
      }
    })
  } catch (error) {
    console.error('Error fetching progress:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { courseId } = await params
    const body = await req.json()
    const { lessonId } = body

    if (!lessonId) {
      return NextResponse.json(
        { error: 'lessonId is required' },
        { status: 400 })
    }

    // Get or create enrollment
    let enrollment = await prisma.courseEnrollment.findFirst({
      where: {
        userId: session.user.id,
        courseId
      }
    })

    if (!enrollment) {
      enrollment = await prisma.courseEnrollment.create({
        data: {
          userId: session.user.id,
          courseId
        }
      })
    }

    const progress = await prisma.lessonProgress.upsert({
      where: {
        lessonId_enrollmentId: {
          enrollmentId: enrollment.id,
          lessonId
        }
      },
      update: {
        completed: true,
        completedAt: new Date()
      },
      create: {
        enrollmentId: enrollment.id,
        lessonId,
        completed: true,
        completedAt: new Date()
      }
    })

    return NextResponse.json(progress)
  } catch (error) {
    console.error('Error updating progress:', error)
    return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 })
  }
}
