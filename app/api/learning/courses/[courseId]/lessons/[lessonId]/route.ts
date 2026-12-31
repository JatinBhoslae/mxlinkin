import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// PATCH /api/learning/courses/[courseId]/lessons/[lessonId] - update lesson
export async function PATCH(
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

    // Verify course ownership
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    })

    if (!course || course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Verify lesson belongs to this course
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { courseId: true }
    })

    if (!lesson || lesson.courseId !== courseId) {
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 })
    }

    const { title, description, duration } = body

    const updated = await prisma.lesson.update({
      where: { id: lessonId },

      data: {
        ...(title && { title }),
        ...(duration && { duration })
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Lesson update error:', error)
    return NextResponse.json(
        { error: 'Failed to update lesson' },
        { status: 500 })
  }
}

// DELETE /api/learning/courses/[courseId]/lessons/[lessonId] - delete lesson
export async function DELETE(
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

    // Verify course ownership,
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true }
    })

    if (!course || course.instructorId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Verify lesson belongs to this course
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { courseId: true }
    })

    if (!lesson || lesson.courseId !== courseId) {
      return NextResponse.json(
        { error: 'Lesson not found' },
        { status: 404 })
    }

    await prisma.lesson.delete({
      where: { id: lessonId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Lesson deletion error:', error)
    return NextResponse.json(
        { error: 'Failed to delete lesson' },
        { status: 500 })
  }
}
