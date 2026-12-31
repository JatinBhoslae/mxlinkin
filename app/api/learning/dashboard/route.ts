import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextResponse } from 'next/server'

// GET /api/learning/dashboard - user's learning dashboard
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    // Get enrollment stats
    const [totalEnrolled, totalCompleted, inProgress] = await Promise.all([
      prisma.courseEnrollment.count({
        where: { userId: session.user.id }
      }),
      prisma.courseEnrollment.count({
        where: { userId: session.user.id, completedAt: { not: null } }
      }),
      prisma.courseEnrollment.count({
        where: { userId: session.user.id, completedAt: null }
      }),
    ])

    // Get active courses (in progress)
    const activeCourses = await prisma.courseEnrollment.findMany({
      where: { userId: session.user.id, completedAt: null },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            thumbnailUrl: true,
            instructor: { select: { name: true } }
          }
        },
        progress: { select: { completed: true } }
      },
      take: 5,
      orderBy: { enrolledAt: 'desc' }
    });

    const activeCoursesWithProgress = activeCourses.map((enrollment) => {
      const completedLessons = enrollment.progress.filter((p) => p.completed).length
      const totalLessons = enrollment.progress.length
      return {
        courseId: enrollment.course.id,
        title: enrollment.course.title,
        instructor: enrollment.course.instructor.name,
        progress: totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0
      }
    })

    // Get recent certificates
    const certificates = await prisma.certificate.findMany({
      where: { enrollment: { userId: session.user.id } },
      include: {
        enrollment: {
          include: {
            course: { select: { title: true } }
          }
        }
      },
      take: 5,
      orderBy: { issuedAt: 'desc' }
    })

    // Get learning streak (days with activity)
    const recentActivity = await prisma.lessonProgress.findMany({
      where: { enrollment: { userId: session.user.id } },
      select: { completedAt: true },
      orderBy: { completedAt: 'desc' }
    })

    let streak = 0
    if (recentActivity.length > 0 && recentActivity[0].completedAt) {
      const currentDate = new Date(recentActivity[0].completedAt)
      const dates = new Set<string>()
      recentActivity.forEach((activity) => {
        if (activity.completedAt) {
          dates.add(activity.completedAt.toISOString().split('T')[0])
        }
      })

      currentDate.setDate(currentDate.getDate() + 1)
      while (dates.has(currentDate.toISOString().split('T')[0])) {
        streak++
        currentDate.setDate(currentDate.getDate() - 1)
      }
    }

    return NextResponse.json({
      stats: {
        totalEnrolled,
        totalCompleted,
        inProgress,
        learningStreak: streak
      },
      activeCourses: activeCoursesWithProgress,
      recentCertificates: certificates.map((cert) => ({
        id: cert.id,
        courseTitle: cert.enrollment.course.title,
        certificateNumber: cert.certificateNumber,
        issuedAt: cert.issuedAt,
        verificationUrl: cert.verificationUrl
      }))
    })
  } catch (error) {
    console.error('Learning dashboard error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch dashboard' },
        { status: 500 })
  }
}
