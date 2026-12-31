import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { courseId } = await params;
  const enrollment = await prisma.courseEnrollment.findUnique({
    where: {
      courseId_userId: {
        courseId,
        userId: session.user.id,
      },
    },
    include: {
      progress: {
        where: { completed: true },
        select: { id: true },
      },
    },
  });

  if (!enrollment) {
    return NextResponse.json({ progress: 0, completedLessons: 0, totalLessons: 0 });
  }

  const totalLessons = await prisma.lesson.count({ where: { courseId } });
  const completedLessons = enrollment.progress.length;
  const progress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  return NextResponse.json({
    progress,
    completedLessons,
    totalLessons,
    enrolledAt: enrollment.enrolledAt,
    completedAt: enrollment.completedAt,
  });
}
