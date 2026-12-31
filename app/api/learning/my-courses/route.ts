import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'

// GET /api/learning/my-courses - get user's enrolled and completed courses
export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') // 'active', 'completed'
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    const where: Prisma.CourseEnrollmentWhereInput = { userId: session.user.id }

    if (status === 'completed') {
      where.completedAt = { not: null }
    } else if (status === 'active') {
      where.completedAt = null
    }

    const [enrollments, total] = await Promise.all([
      prisma.courseEnrollment.findMany({
        where,
        include: {
          course: {
            select: {
              id: true,
              title: true,
              description: true,
              level: true,
              duration: true,
              thumbnailUrl: true,
              rating: true,
              instructor: { select: { id: true, name: true, image: true } }
            }
          },
          progress: {
            select: { completed: true }
          }
        },

        orderBy: { enrolledAt: 'desc' },
        take: limit
      }),
      prisma.courseEnrollment.count({ where }),
    ])

    const courses = enrollments.map((enrollment) => {
      const completedLessons = enrollment.progress.filter((p) => p.completed).length
      const totalLessons = enrollment.progress.length
      const progressPercentage = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0

      return {
        enrollmentId: enrollment.id,
        course: enrollment.course,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
        progress: {
          completedLessons,
          totalLessons,
          percentage: Math.round(progressPercentage)
        }
      }
    })

    return NextResponse.json({
      courses,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    })
  } catch (error) {
    console.error('User courses error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch courses' },
        { status: 500 })
  }
}
