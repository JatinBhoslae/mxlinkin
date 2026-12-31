// Submit Quiz Attempt
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { quizId } = await params;
  const { answers } = await req.json();

  if (!answers || !Array.isArray(answers)) {
    return NextResponse.json(
        { error: 'Answers required' },
        { status: 400 });
  }

  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId }
  });

  if (!quiz) {
    return NextResponse.json(
        { error: 'Quiz not found' },
        { status: 404 });
  }

  const questions = JSON.parse(quiz.questions as string);

  // Auto-grade quiz
  let correctAnswers = 0;
  const gradedAnswers = answers.map((answer: any, index: number) => {
    const question = questions[index];
    const isCorrect = question.correctAnswer === answer.answer;
    if (isCorrect) correctAnswers++;

    return {
      questionId: question.id,
      userAnswer: answer.answer,
      correctAnswer: question.correctAnswer,
      isCorrect
    };
  });

  const score = Math.round((correctAnswers / questions.length) * 100);
  const passed = score >= quiz.passingScore;

  const attempt = await prisma.quizAttempt.create({
    data: {
      id: crypto.randomUUID(),
      quizId,
      userId: session.user.id,
      answers: JSON.stringify(gradedAnswers),
      score,
      passed
    }
  });

  return NextResponse.json({
    ...attempt,
    answers: JSON.parse(attempt.answers as string),
    totalQuestions: questions.length,
    correctAnswers
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; quizId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { quizId } = await params;

  const attempts = await prisma.quizAttempt.findMany({
    where: {
      quizId,
      userId: session.user.id
    },

    orderBy: { completedAt: 'desc' }
  });

  return NextResponse.json(attempts.map(a => ({
    ...a,
    answers: JSON.parse(a.answers as string)
  })));
}
