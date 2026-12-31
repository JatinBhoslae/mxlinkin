import { auth } from '@/lib/api-auth'
import { prisma } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/courses/[courseId] - get course details
export async function GET(_req: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const { courseId } = await params
    const session = await auth()

    const course = await prisma.course.findUnique({
      where: { id: courseId },

      select: {
        id: true,
        description: true,
        category: true,
        level: true,
        duration: true,
        thumbnailUrl: true,
        rating: true,
        enrolled: true,
        createdAt: true,
        instructor: { select: { id: true, name: true, image: true } },
        lessons: {
          select: { id: true, title: true, duration: true, order: true },
          orderBy: { order: 'asc' }
        }
      }
    });

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 }
      );
    }

    // Check if user is enrolled
    let isEnrolled = false
    if (session?.user?.id) {
      const enrollment = await prisma.courseEnrollment.findUnique({
        where: { courseId_userId: { courseId, userId: session.user.id } }
      })
      isEnrolled = !!enrollment
    }

    return NextResponse.json({ ...course, isEnrolled })
  } catch (error) {
    console.error('Course fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch course' },
        { status: 500 })
  }
}

// PUT /api/courses/[courseId] - update course (instructor only)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { courseId } = await params
    const body = await req.json()
    const { title, description, category, level, duration, thumbnailUrl } = body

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

    const updated = await prisma.course.update({
      where: { id: courseId },

      data: {
        ...(title && { title }),
        ...(category !== undefined && { category }),
        ...(level && { level }),
        ...(duration !== undefined && { duration }),
        ...(thumbnailUrl !== undefined && { thumbnailUrl })
      },
      select: {
        id: true,
        description: true,
        category: true,
        level: true,
        duration: true,
        thumbnailUrl: true
      }
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Course update error:', error)
    return NextResponse.json(
      { error: 'Failed to update course' },
      { status: 500 }
    )
  }
}
