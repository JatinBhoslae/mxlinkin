// Course Quizzes/Assessments
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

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

  const { courseId } = await params;
  const { title, description, questions, passingScore, timeLimit } = await req.json();

  if (!title || !questions || !Array.isArray(questions)) {
    return NextResponse.json(
        { error: 'Title and questions required' },
        { status: 400 });
  }

  // Check if user is course instructor
  const course = await prisma.course.findUnique({
    where: { id: courseId }
  });

  if (!course || course.instructorId !== session.user.id) {
    return NextResponse.json(
        { error: 'Only course instructor can create quizzes' },
        { status: 403 });
  }

  const quiz = await prisma.quiz.create({
    data: {
      id: crypto.randomUUID(),
      courseId,
      title,
      description,
      questions: JSON.stringify(questions),
      passingScore: passingScore || 70,
      timeLimit
    }
  });

  return NextResponse.json({
    ...quiz,
    questions: JSON.parse(quiz.questions as string)
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const { courseId } = await params;

  const quizzes = await prisma.quiz.findMany({
    where: { courseId },

    orderBy: { createdAt: 'asc' }
  });

  return NextResponse.json(quizzes.map(q => ({
    ...q,
    questions: JSON.parse(q.questions as string)
  })));
}
