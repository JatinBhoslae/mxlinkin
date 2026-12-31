import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const stream = await prisma.liveStream.findUnique({
      where: { id },
      select: { id: true, viewerCount: true, startedAt: true, endedAt: true },
    });

    if (!stream) {
      return NextResponse.json({ error: 'Stream not found' }, { status: 404 });
    }

    const analytics = await prisma.streamAnalytics.findUnique({ where: { streamId: id } });

    const totalViewers = analytics?.totalViewers ?? stream.viewerCount ?? 0;
    const peakViewers = analytics?.peakViewers ?? stream.viewerCount ?? 0;
    const uniqueViewers = Math.max(totalViewers, stream.viewerCount ?? 0);
    const totalComments = analytics?.totalChatMessages ?? 0;
    const totalShares = 0;
    const totalEngagements = (analytics?.totalReactions ?? 0) + totalComments + totalShares;

    return NextResponse.json({
      streamId: id,
      totalViewers,
      peakViewers,
      uniqueViewers,
      totalEngagements,
      totalComments,
      totalShares,
      averageWatchTime: Number(analytics?.averageWatchTime ?? 0),
      recordedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching stream stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
