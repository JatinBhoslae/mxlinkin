import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const requestedResourceId =
      typeof body?.courseId === 'string'
        ? body.courseId
        : typeof body?.resourceId === 'string'
          ? body.resourceId
          : session.user.id;

    const resourceId = isUuid(requestedResourceId) ? requestedResourceId : session.user.id;

    const stream = await prisma.liveStream.create({
      data: {
        streamType: typeof body?.streamType === 'string' ? body.streamType : 'course',
        resourceId,
        broadcasterId: session.user.id,
        isActive: true,
        viewerCount: 0,
        startedAt: new Date(),
      },
      include: {
        broadcaster: {
          select: {
            id: true,
            name: true,
            image: true,
          },
        },
      },
    });

    return NextResponse.json({
      id: stream.id,
      broadcasterId: stream.broadcasterId,
      broadcasterName: stream.broadcaster?.name ?? 'Unknown Broadcaster',
      broadcasterAvatar: stream.broadcaster?.image ?? null,
      title: typeof body?.title === 'string' ? body.title : `Live Stream ${stream.id.slice(0, 8)}`,
      description: typeof body?.description === 'string' ? body.description : `${stream.streamType} stream`,
      status: 'live',
      privacy: typeof body?.privacy === 'string' ? body.privacy : 'public',
      startedAt: stream.startedAt,
      endedAt: stream.endedAt,
      viewerCount: stream.viewerCount,
      likeCount: 0,
      commentCount: 0,
      coverImageUrl: typeof body?.coverImageUrl === 'string' ? body.coverImageUrl : null,
      streamUrl: `/streams/${stream.id}`,
      topics: Array.isArray(body?.topics) ? body.topics : [],
    });
  } catch (error) {
    console.error('Error starting stream:', error);
    return NextResponse.json({ error: 'Failed to start stream' }, { status: 500 });
  }
}
