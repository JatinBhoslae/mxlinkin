import { auth } from '@/lib/api-auth';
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
    title: `My Stream ${stream.id.slice(0, 8)}`,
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
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') ?? '1'));
    const pageSize = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('pageSize') ?? '20')));
    const skip = (page - 1) * pageSize;

    const owner = { broadcasterId: session.user.id };
    const [streams, total, broadcasts, broadcastTotal] = await Promise.all([
      prisma.liveStream.findMany({
        where: { broadcasterId: session.user.id },
        include: { broadcaster: { select: { name: true, image: true } } },
        orderBy: { startedAt: 'desc' },
        take: skip + pageSize,
      }),
      prisma.liveStream.count({ where: { broadcasterId: session.user.id } }),
      prisma.$queryRaw<Array<{
        id: string; broadcasterId: string; title: string; description: string;
        isPublic: boolean; createdAt: Date; scheduledFor: Date | null; startedAt: Date | null;
      }>>`
        SELECT "id", "broadcasterId", "title", "description", "isPublic", "createdAt", "scheduledFor", "startedAt"
        FROM "BrowserBroadcast"
        WHERE "broadcasterId" = ${owner.broadcasterId}::uuid
        ORDER BY "createdAt" DESC LIMIT ${skip + pageSize}
      `,
      prisma.browserBroadcast.count({ where: owner }),
    ]);

    const rooms = (globalThis as typeof globalThis & {
      mxBroadcastRooms?: Map<string, { seen: number }>;
    }).mxBroadcastRooms;
    const timestamp = Date.now();
    const broadcasterName = session.user.name ?? 'Unknown Broadcaster';
    const history = [...streams.map(toLiveStream), ...broadcasts.map(broadcast => ({
      id: broadcast.id,
      broadcasterId: broadcast.broadcasterId,
      broadcasterName,
      title: broadcast.title,
      description: broadcast.description,
      status: timestamp - (rooms?.get(broadcast.id)?.seen ?? 0) <= 120_000 ? 'live' : broadcast.scheduledFor && !broadcast.startedAt ? 'scheduled' : 'ended',
      privacy: broadcast.isPublic ? 'public' : 'unlisted',
      startedAt: broadcast.startedAt ?? broadcast.scheduledFor ?? broadcast.createdAt,
      streamUrl: `/streams/watch/${broadcast.id}`,
    }))].sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());

    return NextResponse.json({
      streams: history.slice(skip, skip + pageSize),
      total: total + broadcastTotal,
      page,
      pageSize,
    });
  } catch (error) {
    console.error('Error fetching my streams:', error);
    return NextResponse.json({ error: 'Failed to fetch streams' }, { status: 500 });
  }
}
