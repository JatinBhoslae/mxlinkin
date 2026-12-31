import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/learning/recommended - compatibility alias for Flutter provider
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10), 50);

    const enrolled = await prisma.courseEnrollment.findMany({
      where: { userId: session.user.id },
      select: { courseId: true }
    });

    const enrolledCourseIds = enrolled.map((e) => e.courseId);

    const courses = await prisma.course.findMany({
      where: {
        id: {
          notIn: enrolledCourseIds
        }
      },
      include: {
        instructor: {
          select: {
            id: true,
            name: true,
            image: true
          }
        },
        _count: {
          select: {
            enrollments: true
          }
        }
      },
      orderBy: [
        { rating: 'desc' },
        { createdAt: 'desc' }
      ],
      take: limit
    });

    return NextResponse.json(courses);
  } catch (error) {
    console.error('Recommended courses fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch recommended courses' },
      { status: 500 }
    );
  }
}
