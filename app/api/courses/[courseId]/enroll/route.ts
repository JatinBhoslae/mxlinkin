import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/courses/[courseId]/enroll - enroll in a course
export async function POST(req: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { courseId } = await params

    // Check if course exists
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true }
    })

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 })
    }

    // Check if already enrolled
    const existing = await prisma.courseEnrollment.findUnique({
      where: { courseId_userId: { courseId, userId: session.user.id } }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Already enrolled' },
        { status: 400 })
    }

    // Create enrollment and lesson progress records
    const enrollment = await prisma.courseEnrollment.create({
      data: {
        courseId,
        userId: session.user.id,
        // Create progress records for all lessons
        progress: {
          create: (
            await prisma.lesson.findMany({
              where: { courseId },
              select: { id: true }
            })
          ).map((lesson) => ({
            lessonId: lesson.id
          }))
        }
      },
      select: {
        id: true
      }
    })

    // Increment enrollment count
    await prisma.course.update({
      where: { id: courseId },

      data: { enrolled: { increment: 1 } }
    })

    return NextResponse.json(enrollment, { status: 201 })
  } catch (error) {
    console.error('Enrollment error:', error)
    return NextResponse.json(
        { error: 'Failed to enroll' },
        { status: 500 })
  }
}
