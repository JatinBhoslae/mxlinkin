import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { courseId, lessonId } = await params;
  const notes = await prisma.courseNote.findMany({
    where: {
      courseId,
      lessonId,
      userId: session.user.id,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return NextResponse.json(notes);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ courseId: string; lessonId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { courseId, lessonId } = await params;
  const body = await req.json().catch(() => ({}));
  const content = typeof body?.content === 'string' ? body.content.trim() : '';
  if (!content) {
    return NextResponse.json({ error: 'content is required' }, { status: 400 });
  }

  const note = await prisma.courseNote.create({
    data: {
      courseId,
      lessonId,
      userId: session.user.id,
      content,
      timestamp: typeof body?.timestamp === 'number' ? body.timestamp : null,
    },
  });

  return NextResponse.json(note, { status: 201 });
}
