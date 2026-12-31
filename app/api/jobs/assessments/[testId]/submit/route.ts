// Take Assessment Test
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ testId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { testId } = await params;
  const { answers } = await req.json();

  if (!answers || !Array.isArray(answers)) {
    return NextResponse.json(
        { error: 'Answers required' },
        { status: 400 });
  }

  const test = await prisma.assessmentTest.findUnique({
    where: { id: testId }
  });

  if (!test) {
    return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 });
  }

  const questions = test.questions as any[];
  
  // Auto-grade the test
  let correctAnswers = 0;
  const gradedAnswers = answers.map((answer, index) => {
    const question = questions[index];
    const isCorrect = answer === question.correctAnswer;
    if (isCorrect) correctAnswers++;
    
    return {
      questionIndex: index,
      userAnswer: answer,
      correctAnswer: question.correctAnswer,
      isCorrect
    };
  });

  const score = (correctAnswers / questions.length) * 100;
  const passed = score >= test.passingScore;

  const attempt = await prisma.testAttempt.create({
    data: {
      id: crypto.randomUUID(),
      testId,
      userId: session.user.id,
      jobId: test.jobId,
      answers: gradedAnswers,
      score,
      passed,
      completedAt: new Date()
    }
  });

  return NextResponse.json({
    attemptId: attempt.id,
    score,
    passed,
    correctAnswers,
    totalQuestions: questions.length,
    gradedAnswers: passed ? gradedAnswers : undefined, // Only show answers if passed
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ testId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { testId } = await params;

  const test = await prisma.assessmentTest.findUnique({
    where: { id: testId },
    select: {
      id: true,
      description: true,
      questions: true,
      timeLimit: true,
      passingScore: true,
      isRequired: true
    }
  });

  if (!test) {
    return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 });
  }

  // Remove correct answers from questions
  const questions = (test.questions as any[]).map((q: any) => ({
    question: q.question,
    options: q.options,
    type: q.type
  }));

  return NextResponse.json({
    ...test,
    questions
  });
}
