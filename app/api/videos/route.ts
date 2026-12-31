// Video Upload and Metadata
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body?.videoUrl) {
    return NextResponse.json({ error: 'videoUrl is required' }, { status: 400 });
  }

  const video = await prisma.video.create({
    data: {
      userId: session.user.id,
      title: body.title || null,
      description: body.description || null,
      videoUrl: body.videoUrl,
      thumbnailUrl: body.thumbnailUrl || null,
      duration: body.duration || null,
      fileSize: body.fileSize || null,
      status: 'ready',
    },
  });

  return NextResponse.json({ success: true, data: video }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '20', 10);
  const userId = searchParams.get('userId');
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = { status: 'ready' };
  if (userId) where.userId = userId;

  const [videos, total] = await Promise.all([
    prisma.video.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.video.count({ where }),
  ]);

  return NextResponse.json({
    videos,
    total,
    page,
    limit,
    hasMore: skip + limit < total,
  });
}