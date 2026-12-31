// Peer Review Assignments API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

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

    // Get all peer review assignments for this course
    // Note: Using a simple approach - storing assignments as JSON in course metadata
    // In a real system, you'd have a separate Assignment table
    
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        description: true
      }
    });

    if (!course) {
      return NextResponse.json(
        { error: 'Course not found' },
        { status: 404 });
    }

    // Mock assignments for now - in production you'd query from database
    const assignments = [
      {
        id: 'assignment-1',
        courseId,
        title: 'Project Proposal',
        description: 'Submit a detailed project proposal outlining your approach',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        maxScore: 100,
        peerReviewCount: 3,
        rubric: [
          { criteria: 'Clarity', maxPoints: 25, description: 'Is the proposal clear and well-structured?' },
          { criteria: 'Feasibility', maxPoints: 25, description: 'Is the project realistic and achievable?' },
          { criteria: 'Innovation', maxPoints: 25, description: 'Does it show creative thinking?' },
          { criteria: 'Completeness', maxPoints: 25, description: 'Are all required sections included?' }
        ]
      }
    ];

    return NextResponse.json({ assignments });
  } catch (error) {
    console.error('Error fetching assignments:', error);
    return NextResponse.json(
        { error: 'Failed to fetch assignments' },
        { status: 500 });
  }
}
