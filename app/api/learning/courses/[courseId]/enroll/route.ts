import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { requirePremium } from '@/lib/premium-middleware'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/learning/courses/[courseId]/enroll - enroll in a course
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

    // Check if course exists
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true, instructorId: true }
    })

    if (!course) {
      return NextResponse.json(
        { error: 'Course not available' },
        { status: 404 })
    }

    // Prevent self-enrollment
    if (course.instructorId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot enroll in your own course' },
        { status: 400 })
    }

    // Check for existing enrollment
    const existing = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId: session.user.id
        }
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Already enrolled in this course' },
        { status: 400 })
    }

    // Create enrollment
    const enrollment = await prisma.courseEnrollment.create({
      data: {
        courseId,
        userId: session.user.id
      },

      include: {
        course: { select: { id: true, title: true } }
      }
    })

    // Create notification for student
    await prisma.notification.create({
      data: {
        userId: session.user.id,
        type: 'COURSE_STARTED',
        data: {
          courseId,
          courseTitle: course.title,
          message: `Welcome to ${course.title}! Your enrollment is confirmed.`
        }
      }
    })

    return NextResponse.json(enrollment, { status: 201 })
  } catch (error) {
    console.error('Enrollment error:', error)
    return NextResponse.json(
        { error: 'Failed to enroll in course' },
        { status: 500 })
  }
}

// GET /api/learning/courses/[courseId]/enroll - get enrollment status
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ enrolled: false })
    }

    const { courseId } = await params

    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId: session.user.id
        }
      },
      select: {
        id: true,
        completedAt: true
      }
    })

    if (!enrollment) {
      return NextResponse.json({ enrolled: false })
    }

    return NextResponse.json({ enrolled: true, enrollment })
  } catch (error) {
    console.error('Enrollment status error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch enrollment status' },
        { status: 500 })
  }
}
