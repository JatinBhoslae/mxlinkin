import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ courseId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { courseId } = await params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    return NextResponse.json({ error: 'Course not found' }, { status: 404 });
  }

  const enrollment = await prisma.courseEnrollment.upsert({
    where: {
      courseId_userId: {
        courseId,
        userId: session.user.id,
      },
    },
    update: {},
    create: {
      courseId,
      userId: session.user.id,
    },
  });

  return NextResponse.json({ success: true, enrollment });
}
