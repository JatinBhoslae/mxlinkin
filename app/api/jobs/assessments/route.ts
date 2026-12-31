// Assessment Tests for Jobs
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { jobId, title, description, questions, timeLimit, passingScore, isRequired, action, testId, applicantId, answers } = await req.json();

  // Create new assessment
  if (!action || action === 'CREATE') {
    if (!jobId || !title || !questions) {
      return NextResponse.json(
        { error: 'Job ID, title, and questions required' },
        { status: 400 });
    }

    // Verify user is the job poster
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      select: { posterId: true }
    });

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 });
    }

    if (job.posterId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    const test = await prisma.assessmentTest.create({
      data: {
        id: crypto.randomUUID(),
        jobId,
        title,
        description,
        questions,
        timeLimit: timeLimit || 60,
        passingScore: passingScore || 70,
        isRequired: isRequired || false
      }
    });

    return NextResponse.json({ test });
  }

  // Submit test answers
  if (action === 'SUBMIT') {
    if (!testId || !applicantId || !answers) {
      return NextResponse.json(
        { error: 'TestId, applicantId, and answers required' },
        { status: 400 }
      );
    }

    const test = await prisma.assessmentTest.findUnique({
      where: { id: testId }
    });

    if (!test) {
      return NextResponse.json(
        { error: 'Test not found' },
        { status: 404 });
    }

    // Score the test
    let score = 0;
    const questions = (test.questions as any[]) || [];
    const totalPoints = questions.reduce((sum, q) => sum + (q.pointsValue || 0), 0);
    
    questions.forEach((q, idx) => {
      const userAnswer = answers[idx]?.answer;
      if (q.type === 'MULTIPLE_CHOICE' && userAnswer === q.correctAnswer) {
        score += q.pointsValue || 0;
      }
    });

    const percentage = (score / totalPoints) * 100;
    const passed = percentage >= test.passingScore;

    // Get job ID for reference
    const jobId = test.jobId;

    // Create submission
    const submission = await prisma.testAttempt.create({
      data: {
        testId,
        userId: applicantId,
        jobId,
        answers,
        score: percentage,
        passed,
        completedAt: new Date()
      }
    });

    return NextResponse.json({ submission, passed });
  }

  return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get('jobId');
  const testId = searchParams.get('testId');

  if (testId) {
    const test = await prisma.assessmentTest.findUnique({
      where: { id: testId }
    });
    return NextResponse.json({ test });
  }

  if (jobId) {
    const tests = await prisma.assessmentTest.findMany({
      where: { jobId }
    });
    return NextResponse.json({ tests });
  }

  const tests = await prisma.assessmentTest.findMany();
  return NextResponse.json({ tests });
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { testId, title, description, questions, timeLimit, passingScore } = await req.json();

  if (!testId) {
    return NextResponse.json(
        { error: 'Test ID required' },
        { status: 400 });
  }

  const totalPoints = questions?.reduce((sum: number, q: any) => sum + (q.pointsValue || 0), 0) || 0;

  const test = await prisma.assessmentTest.update({
    where: { id: testId },
    data: {
      title,
      questions,
      timeLimit,
      passingScore
    }
  });

  return NextResponse.json({ test });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const testId = searchParams.get('id');

  if (!testId) {
    return NextResponse.json(
        { error: 'Test ID required' },
        { status: 400 });
  }

  await prisma.assessmentTest.delete({
    where: { id: testId }
  });

  return NextResponse.json({ success: true });
}
