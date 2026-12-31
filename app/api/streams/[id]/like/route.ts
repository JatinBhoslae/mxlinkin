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
    const stream = await prisma.liveStream.findUnique({ where: { id }, select: { id: true } });
    if (!stream) {
      return NextResponse.json({ error: 'Stream not found' }, { status: 404 });
    }

    await prisma.streamAnalytics.upsert({
      where: { streamId: id },
      update: { totalReactions: { increment: 1 } },
      create: { streamId: id, streamType: 'event', totalReactions: 1 },
    });

    return NextResponse.json({ success: true, streamId: id, liked: true });
  } catch (error) {
    console.error('Error liking stream:', error);
    return NextResponse.json({ error: 'Failed to like stream' }, { status: 500 });
  }
}
