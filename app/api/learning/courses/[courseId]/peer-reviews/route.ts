// Peer Review API - Submit and receive peer reviews for assignments
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const createPeerReviewSchema = z.object({
  assignmentId: z.string(),
  revieweeId: z.string(),
  rating: z.number().int().min(1).max(5),
  feedback: z.string().min(1)
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId } = await params;
    const body = await req.json();
    const { assignmentId, revieweeId, rating, feedback } = createPeerReviewSchema.parse(body);

    // Verify course enrollment
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          userId: session.user.id,
          courseId
        }
      }
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Must be enrolled in course to submit peer reviews' },
        { status: 403 });
    }

    // Cannot review yourself
    if (revieweeId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot review your own work' },
        { status: 400 });
    }

    // Check if already reviewed this assignment
    const existingReview = await prisma.peerReview.findFirst({
      where: {
        assignmentId,
        reviewerId: session.user.id,
        revieweeId
      }
    });

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already reviewed this assignment' },
        { status: 400 });
    }

    const peerReview = await prisma.peerReview.create({
      data: {
        courseId,
        assignmentId,
        reviewerId: session.user.id,
        revieweeId,
        rating,
        feedback
      },
      include: {
        reviewer: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        reviewee: {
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
      review: peerReview
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating peer review:', error);
    return NextResponse.json(
        { error: 'Failed to create peer review' },
        { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId } = await params;
    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get('assignmentId');
    const type = searchParams.get('type'); // 'given' or 'received'

    // Verify course enrollment
    const enrollment = await prisma.courseEnrollment.findUnique({
      where: {
        courseId_userId: {
          userId: session.user.id,
          courseId
        }
      }
    });

    if (!enrollment) {
      return NextResponse.json(
        { error: 'Must be enrolled in course to view peer reviews' },
        { status: 403 });
    }

    const where: any = { courseId };

    if (assignmentId) {
      where.assignmentId = assignmentId;
    }

    if (type === 'given') {
      where.reviewerId = session.user.id;
    } else if (type === 'received') {
      where.revieweeId = session.user.id;
    }

    const reviews = await prisma.peerReview.findMany({
      where,
      include: {
        reviewer: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        reviewee: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        }
      },

      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({ 
      success: true, 
      reviews 
    });
  } catch (error) {
    console.error('Error fetching peer reviews:', error);
    return NextResponse.json(
        { error: 'Failed to fetch peer reviews' },
        { status: 500 });
  }
}
