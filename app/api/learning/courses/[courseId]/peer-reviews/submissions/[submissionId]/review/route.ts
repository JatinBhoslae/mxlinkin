// Peer Review - Submit Review
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; submissionId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { courseId, submissionId } = await params;
    const body = await req.json();
    const { scores, overallFeedback, isAnonymous } = body;

    if (!scores || !overallFeedback) {
      return NextResponse.json(
        { error: 'Scores and feedback are required' },
        { status: 400 });
    }

    // Calculate total score and average rating
    const totalScore = scores.reduce((sum: number, s: any) => sum + s.score, 0);
    const averageRating = Math.round((totalScore / scores.length) / 20); // Convert to 1-5 scale

    // Create peer review
    const peerReview = await prisma.peerReview.create({
      data: {
        courseId,
        assignmentId: submissionId, // Using submissionId as assignmentId for now
        reviewerId: session.user.id,
        revieweeId: 'temp-reviewee-id', // In real system, get from submission
        rating: Math.max(1, Math.min(5, averageRating)),
        feedback: overallFeedback
      }
    });

    return NextResponse.json({
      success: true,
      review: peerReview
    });
  } catch (error) {
    console.error('Error submitting review:', error);
    return NextResponse.json(
        { error: 'Failed to submit review' },
        { status: 500 });
  }
}
