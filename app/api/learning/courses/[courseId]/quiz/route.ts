import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/learning/courses/[courseId]/quiz - compatibility alias for Flutter provider
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  try {
    const session = await auth();
    const { courseId } = await params;

    const quiz = await prisma.quiz.findFirst({
      where: { courseId },
      orderBy: { createdAt: 'asc' }
    });

    if (!quiz) {
      return NextResponse.json(null);
    }

    let latestAttempt = null;
    if (session?.user?.id) {
      latestAttempt = await prisma.quizAttempt.findFirst({
        where: {
          quizId: quiz.id,
          userId: session.user.id
        },
        orderBy: { completedAt: 'desc' },
        select: {
          id: true,
          score: true,
          passed: true,
          completedAt: true
        }
      });
    }

    return NextResponse.json({
      ...quiz,
      questions: typeof quiz.questions === 'string' ? JSON.parse(quiz.questions) : quiz.questions,
      latestAttempt
    });
  } catch (error) {
    console.error('Course quiz fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quiz' },
      { status: 500 }
    );
  }
}
