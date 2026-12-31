import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ uploadId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { uploadId } = await params;
    const upload = await prisma.upload.findUnique({
      where: { id: uploadId },
      select: { id: true, userId: true },
    });

    if (!upload || upload.userId !== session.user.id) {
      return NextResponse.json({ uploadId, percent: 0, completed: false, status: 'not_found' });
    }

    return NextResponse.json({
      uploadId,
      percent: 100,
      completed: true,
      status: 'completed',
    });
  } catch (error) {
    console.error('Error fetching upload progress:', error);
    return NextResponse.json({ error: 'Failed to fetch upload progress' }, { status: 500 });
  }
}
