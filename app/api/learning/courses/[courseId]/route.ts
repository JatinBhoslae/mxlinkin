import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/learning/courses/[courseId] - get course details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const { courseId } = await params

    const course = await prisma.course.findUnique({
      where: { id: courseId },

      include: {
        instructor: { select: { id: true, name: true, image: true } },
        _count: { select: { enrollments: true } }
      }
    })

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 })
    }

    return NextResponse.json(course)
  } catch (error) {
    console.error('Course fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch course' },
        { status: 500 })
  }
}

// PATCH /api/learning/courses/[courseId] - update course details or publish
export async function PATCH(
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

    // Verify ownership
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    })

    if (!course || course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    const { title, description, level, category, duration } = body

    const updated = await prisma.course.update({
      where: { id: courseId },

      data: {
        ...(title && { title }),
        ...(level && { level }),
        ...(category && { category }),
        ...(duration && { duration })
      },

      include: {
        instructor: { select: { id: true, name: true, image: true } }
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Course update error:', error)
    return NextResponse.json(
        { error: 'Failed to update course' },
        { status: 500 })
  }
}

// DELETE /api/learning/courses/[courseId] - delete course (instructor only)
export async function DELETE(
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

    // Verify ownership
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    })

    if (!course || course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    await prisma.course.delete({
      where: { id: courseId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Course deletion error:', error)
    return NextResponse.json(
        { error: 'Failed to delete course' },
        { status: 500 })
  }
}
