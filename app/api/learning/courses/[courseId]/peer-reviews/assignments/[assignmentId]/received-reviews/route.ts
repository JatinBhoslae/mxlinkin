// Peer Review - Received Reviews
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; assignmentId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId, assignmentId } = await params;

    // Get reviews received on my submission
    const reviews = await prisma.peerReview.findMany({
      where: {
        courseId,
        assignmentId,
        revieweeId: session.user.id
      },
      include: {
        reviewer: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform to match UI expectations
    const formattedReviews = reviews.map((review) => ({
      id: review.id,
      submissionId: review.assignmentId,
      reviewerId: review.reviewerId,
      scores: [
        { criteria: 'Overall', score: review.rating * 20, feedback: review.feedback }
      ],
      totalScore: review.rating * 20,
      overallFeedback: review.feedback,
      isAnonymous: false,
      submittedAt: review.createdAt.toISOString(),
      reviewer: review.reviewer
    }));

    return NextResponse.json({ reviews: formattedReviews });
  } catch (error) {
    console.error('Error fetching received reviews:', error);
    return NextResponse.json(
        { error: 'Failed to fetch received reviews' },
        { status: 500 });
  }
}
