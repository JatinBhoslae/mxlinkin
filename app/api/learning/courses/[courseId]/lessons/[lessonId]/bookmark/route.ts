import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { courseId, lessonId } = await params;
  const enrollment = await prisma.courseEnrollment.findUnique({
    where: {
      courseId_userId: {
        courseId,
        userId: session.user.id,
      },
    },
    select: { id: true },
  });

  if (!enrollment) {
    return NextResponse.json({ error: 'Enrollment not found' }, { status: 404 });
  }

  const progress = await prisma.lessonProgress.upsert({
    where: {
      lessonId_enrollmentId: {
        lessonId,
        enrollmentId: enrollment.id,
      },
    },
    update: {},
    create: {
      lessonId,
      enrollmentId: enrollment.id,
      completed: false,
    },
  });

  return NextResponse.json({ success: true, bookmarked: true, progressId: progress.id });
}
