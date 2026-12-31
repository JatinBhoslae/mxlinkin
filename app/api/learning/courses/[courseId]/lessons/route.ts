import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/learning/courses/[courseId]/lessons - create a lesson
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
    const { title, description, duration } = body

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 })
    }

    // Verify course ownership
    const course = await prisma.course.findUnique({
      where: { id: courseId },

      select: { instructorId: true, _count: { select: { lessons: true } } }
    })

    if (!course || course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Create lesson
    const lesson = await prisma.lesson.create({
      data: {
        courseId,
        title,
        description,
        duration,
        order: course._count.lessons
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

// GET /api/learning/courses/[courseId]/lessons - list lessons for a course
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const { courseId } = await params

    const lessons = await prisma.lesson.findMany({
      where: { courseId },

      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ lessons })
  } catch (error) {
    console.error('Lessons fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch lessons' },
        { status: 500 })
  }
}
