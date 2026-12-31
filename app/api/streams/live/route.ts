import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function mapStatus(isActive: boolean, endedAt: Date | null) {
  if (endedAt) return 'ended';
  if (isActive) return 'live';
  return 'idle';
}

function toLiveStream(stream: any) {
  return {
    id: stream.id,
    broadcasterId: stream.broadcasterId,
    broadcasterName: stream.broadcaster?.name ?? 'Unknown Broadcaster',
    broadcasterAvatar: stream.broadcaster?.image ?? null,
    title: `Live Stream ${stream.id.slice(0, 8)}`,
    description: `${stream.streamType} stream`,
    status: mapStatus(stream.isActive, stream.endedAt),
    privacy: 'public',
    startedAt: stream.startedAt,
    endedAt: stream.endedAt,
    viewerCount: stream.viewerCount ?? 0,
    likeCount: 0,
    commentCount: 0,
    streamUrl: `/streams/${stream.id}`,
    topics: [],
  };
}

export async function GET(req: NextRequest) {
  try {
    const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') ?? '1'));
    const pageSize = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('pageSize') ?? '20')));
    const skip = (page - 1) * pageSize;

    const [streams, total] = await Promise.all([
      prisma.liveStream.findMany({
        where: { isActive: true },
        include: { broadcaster: { select: { name: true, image: true } } },
        orderBy: { startedAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.liveStream.count({ where: { isActive: true } }),
    ]);

    return NextResponse.json({
      streams: streams.map(toLiveStream),
      total,
      page,
      pageSize,
    });
  } catch (error) {
    console.error('Error fetching live streams:', error);
    return NextResponse.json({ error: 'Failed to fetch live streams' }, { status: 500 });
  }
}
