import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/courses/[courseId]/lessons - create lesson
export async function POST(req: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { courseId } = await params
    const body = await req.json()
    const { title, description, videoUrl, duration, order } = body

    if (!title || order === undefined) {
      return NextResponse.json(
        { error: 'Title and order are required' },
        { status: 400 })
    }

    // Verify instructor
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    })

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 })
    }

    if (course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 })
    }

    const lesson = await prisma.lesson.create({
      data: {
        courseId,
        title,
        description: description || null,
        videoUrl: videoUrl || null,
        duration: duration || null,
        order
      },
      select: {
        id: true,
        description: true,
        videoUrl: true,
        duration: true,
        order: true
      }
    })

    return NextResponse.json(lesson, { status: 201 })
  } catch (error) {
    console.error('Lesson creation error:', error)
    return NextResponse.json(
        { error: 'Failed to create lesson' },
        { status: 500 })
  }
}

// GET /api/courses/[courseId]/lessons - get course lessons
export async function GET(_req: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const { courseId } = await params
    const session = await auth()

    const lessons = await prisma.lesson.findMany({
      where: { courseId },

      select: {
        id: true,
        description: true,
        videoUrl: true,
        duration: true,
        order: true
      },

      orderBy: { order: 'asc' }
    })

    // If user is enrolled, get progress
    let lessonsWithProgress = lessons
    if (session?.user?.id) {
      const enrollment = await prisma.courseEnrollment.findUnique({
        where: { courseId_userId: { courseId, userId: session.user.id } },
        select: { id: true }
      })

      if (enrollment) {
        const progressRecords = await prisma.lessonProgress.findMany({
          where: { enrollmentId: enrollment.id },
          select: { lessonId: true, completed: true, watchedDuration: true }
        })

        const progressMap = new Map(progressRecords.map((p) => [p.lessonId, p]))

        lessonsWithProgress = lessons.map((lesson) => {
          const progress = progressMap.get(lesson.id)
          return {
            ...lesson,
            completed: progress?.completed || false,
            watchedDuration: progress?.watchedDuration || 0
          }
        })
      }
    }

    return NextResponse.json(lessonsWithProgress)
  } catch (error) {
    console.error('Lessons fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch lessons' },
        { status: 500 })
  }
}
