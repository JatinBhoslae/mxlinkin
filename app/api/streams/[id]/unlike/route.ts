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

    const analytics = await prisma.streamAnalytics.findUnique({ where: { streamId: id }, select: { id: true, totalReactions: true } });
    if (analytics && analytics.totalReactions > 0) {
      await prisma.streamAnalytics.update({
        where: { streamId: id },
        data: { totalReactions: { decrement: 1 } },
      });
    }

    return NextResponse.json({ success: true, streamId: id, liked: false });
  } catch (error) {
    console.error('Error unliking stream:', error);
    return NextResponse.json({ error: 'Failed to unlike stream' }, { status: 500 });
  }
}
