import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { courseId } = await params;
    const body = await req.json().catch(() => ({}));
    const rating = Number(body?.rating ?? 0);
    const review = typeof body?.review === 'string' ? body.review : null;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'rating must be an integer between 1 and 5' }, { status: 400 });
    }

    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId: session.user.id,
        },
      },
      select: { id: true },
    });

    if (!enrollment) {
      return NextResponse.json({ error: 'Must be enrolled in course to rate' }, { status: 403 });
    }

    const courseRating = await prisma.courseRating.upsert({
      where: {
        courseId_userId: {
          courseId,
          userId: session.user.id,
        },
      },
      update: {
        rating,
        review,
      },
      create: {
        courseId,
        userId: session.user.id,
        rating,
        review,
      },
    });

    return NextResponse.json({
      success: true,
      rating: courseRating,
    });
  } catch (error) {
    console.error('Error rating course:', error);
    return NextResponse.json({ error: 'Failed to rate course' }, { status: 500 });
  }
}
