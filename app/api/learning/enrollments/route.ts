import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'

// GET /api/learning/enrollments - get user's enrollments
export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 })
    }

    const where: Prisma.CourseEnrollmentWhereInput = {
      userId: session.user.id
    }

    const enrollments = await prisma.courseEnrollment.findMany({
      where,
      include: {
        course: {
          select: {
            id: true,
            title: true,
            description: true,
            level: true,
            thumbnailUrl: true,
            instructor: { select: { id: true, name: true, image: true } }
          }
        }
      },

      orderBy: { enrolledAt: 'desc' }
    })

    return NextResponse.json({ enrollments })
  } catch (error) {
    console.error('Enrollments fetch error:', error)
    return NextResponse.json(
        { error: 'Failed to fetch enrollments' },
        { status: 500 })
  }
}
