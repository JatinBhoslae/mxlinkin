import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/learning/analytics/courses/[courseId] - get course analytics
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

    // Verify user is instructor for this course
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
        { error: 'Not authorized' },
        { status: 403 })
    }

    // Get enrollment stats
    const enrollments = await prisma.courseEnrollment.findMany({
      where: { courseId },

      select: {
        id: true,
        enrolledAt: true,
        completedAt: true,
        progress: { select: { completed: true } }
      }
    })

    const totalEnrollments = enrollments.length
    const completedEnrollments = enrollments.filter((e) => e.completedAt).length
    const completionRate = totalEnrollments > 0 ? (completedEnrollments / totalEnrollments) * 100 : 0

    // Get lesson completion rates
    const lessons = await prisma.lesson.findMany({
      where: { courseId },

      select: {
        id: true,
        title: true,
        progress: { select: { completed: true } }
      }
    })

    const lessonStats = lessons.map((lesson) => {
      const completions = lesson.progress.filter((p) => p.completed).length
      return {
        lessonId: lesson.id,
        title: lesson.title,
        completions,
        completionRate: totalEnrollments > 0 ? (completions / totalEnrollments) * 100 : 0
      }
    })

    // Get enrollment trends (by week)
    const enrollmentsByWeek: Record<string, number> = {}
    enrollments.forEach((enrollment) => {
      const weekStart = new Date(enrollment.enrolledAt)
      weekStart.setDate(weekStart.getDate() - weekStart.getDay())
      const weekKey = weekStart.toISOString().split('T')[0]
      enrollmentsByWeek[weekKey] = (enrollmentsByWeek[weekKey] || 0) + 1
    })

    return NextResponse.json({
      courseId,
      totalEnrollments,
      completedEnrollments,
      completionRate: Math.round(completionRate * 100) / 100,
      averageCompletionTime: null, // Would need to track this
      lessonStats,
      enrollmentsByWeek,
      averageRating: 0, // Would calculate from reviews
      totalReviews: 0, // Would count reviews
    })
  } catch (error) {
    console.error('Course analytics error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch analytics' },
        { status: 500 })
  }
}
