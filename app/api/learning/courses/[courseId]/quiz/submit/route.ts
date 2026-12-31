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
    const answers = Array.isArray(body?.answers) ? body.answers : [];

    const quiz = await prisma.quiz.findFirst({
      where: { courseId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, questions: true, passingScore: true },
    });

    if (!quiz) {
      return NextResponse.json({ error: 'Quiz not found' }, { status: 404 });
    }

    const questions = Array.isArray(quiz.questions) ? quiz.questions as Array<Record<string, unknown>> : [];
    const total = questions.length;
    let correct = 0;

    questions.forEach((question, index) => {
      const expected = question.correctAnswer;
      const provided = answers[index]?.['answer'] ?? answers[index];
      if (provided !== undefined && expected !== undefined && String(provided) === String(expected)) {
        correct += 1;
      }
    });

    const percentage = total > 0 ? (correct / total) * 100 : 0;
    const passed = percentage >= Number(quiz.passingScore ?? 70);

    await prisma.quizAttempt.create({
      data: {
        quizId: quiz.id,
        userId: session.user.id,
        answers,
        score: percentage,
        passed,
      },
    });

    return NextResponse.json({
      score: correct,
      total,
      percentage,
      passed,
    });
  } catch (error) {
    console.error('Error submitting quiz:', error);
    return NextResponse.json({ error: 'Failed to submit quiz' }, { status: 500 });
  }
}
