import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { courseId } = await params;

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true },
  });

  if (!course) {
    return NextResponse.json({ error: 'Course not available' }, { status: 404 });
  }

  await prisma.courseEnrollment.upsert({
    where: {
      courseId_userId: {
        courseId,
        userId: session.user.id,
      },
    },
    create: {
      courseId,
      userId: session.user.id,
    },
    update: {},
  });

  return NextResponse.json({ success: true, saved: true, courseId });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { courseId } = await params;
  await prisma.courseEnrollment.deleteMany({
    where: {
      courseId,
      userId: session.user.id,
    },
  });

  return NextResponse.json({ success: true, saved: false, courseId });
}
