import { prisma } from '@/lib/db'
import { auth } from '@/lib/api-auth'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod';

const createRatingSchema = z.object({
  rating: z.number().int().min(1).max(5),
  review: z.string().optional()
});

// GET /api/learning/courses/[courseId]/ratings - get course ratings and reviews
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
    }

    const { courseId } = await params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);

    // Verify course exists
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true }
    });

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 });
    }

    const skip = (page - 1) * limit;

    const [ratings, total, avgRating, ratingCounts] = await Promise.all([
      prisma.courseRating.findMany({
        where: { courseId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true
            }
          }
        },
        orderBy: [
          { isHelpful: 'desc' }
        ],
        skip,
        take: limit
      }),
      prisma.courseRating.count({ where: { courseId } }),
      prisma.courseRating.aggregate({
        where: { courseId },
        _avg: { rating: true }
      }),
      prisma.courseRating.groupBy({
        by: ['rating'],
        where: { courseId },
        _count: { rating: true }
      })
    ]);

    // Build rating distribution
    const ratingDistribution: Record<number, number> = {
      5: 0, 4: 0, 3: 0, 2: 0, 1: 0
    };
    ratingCounts.forEach(rc => {
      ratingDistribution[rc.rating] = rc._count.rating;
    });

    return NextResponse.json({ 
      success: true,
      ratings,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      averageRating: avgRating._avg.rating || 0,
      ratingDistribution
    });
  } catch (error) {
    console.error('Course ratings error:', error);
    return NextResponse.json(
        { error: 'Failed to fetch ratings' },
        { status: 500 });
  }
}

// POST /api/learning/courses/[courseId]/ratings - submit a rating/review
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
    }

    const { courseId } = await params;
    const body = await req.json();
    const { rating, review } = createRatingSchema.parse(body);

    // Verify user is enrolled in course
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          userId: session.user.id,
          courseId
        }
      },
      select: { id: true }
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Must be enrolled in course to rate it' },
        { status: 403 }
      );
    }

    // Check if already rated
    const existingRating = await prisma.courseRating.findUnique({
      where: {
        courseId_userId: {
          userId: session.user.id,
          courseId
        }
      }
    });

    if (existingRating) {
      return NextResponse.json(
        { error: 'You have already rated this course. Use PATCH to update.' },
        { status: 400 });
    }

    const courseRating = await prisma.courseRating.create({
      data: {
        courseId,
        userId: session.user.id,
        rating,
        review
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        }
      }
    });

    return NextResponse.json({ 
      success: true, 
      rating: courseRating
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Course review error:', error);
    return NextResponse.json(
        { error: 'Failed to submit review' },
        { status: 500 });
  }
}

