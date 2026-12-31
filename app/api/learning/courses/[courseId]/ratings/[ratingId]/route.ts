// Individual Course Rating - Update, Delete
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateRatingSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  review: z.string().optional()
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; ratingId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { ratingId } = await params;
    const body = await req.json();
    const data = updateRatingSchema.parse(body);

    // Check ownership
    const existingRating = await prisma.courseRating.findUnique({
      where: { id: ratingId },
      select: { userId: true }
    });

    if (!existingRating) {
      return NextResponse.json(
        { error: 'Rating not found' },
        { status: 404 });
    }

    if (existingRating.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    const rating = await prisma.courseRating.update({
      where: { id: ratingId },
      data,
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
      rating 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating course rating:', error);
    return NextResponse.json(
        { error: 'Failed to update rating' },
        { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; ratingId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { ratingId } = await params;

    // Check ownership
    const existingRating = await prisma.courseRating.findUnique({
      where: { id: ratingId },
      select: { userId: true }
    });

    if (!existingRating) {
      return NextResponse.json(
        { error: 'Rating not found' },
        { status: 404 });
    }

    if (existingRating.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.courseRating.delete({
      where: { id: ratingId }
    });

    return NextResponse.json({ 
      success: true, 
      message: 'Rating deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting course rating:', error);
    return NextResponse.json(
        { error: 'Failed to delete rating' },
        { status: 500 });
  }
}
