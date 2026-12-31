import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const stream = await prisma.liveStream.findUnique({ where: { id } });
    if (!stream) {
      return NextResponse.json({ error: 'Stream not found' }, { status: 404 });
    }
    if (stream.broadcasterId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updated = await prisma.liveStream.update({
      where: { id },
      data: { isActive: false, endedAt: new Date() },
      select: { id: true, isActive: true, endedAt: true },
    });

    return NextResponse.json({ success: true, stream: updated });
  } catch (error) {
    console.error('Error ending stream:', error);
    return NextResponse.json({ error: 'Failed to end stream' }, { status: 500 });
  }
}
