// Video View Tracking
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ videoId: string }> },
) {
  const session = await auth();
  const { videoId } = await params;
  const { watchTime } = await req.json();

  // Track video view
  const view = await prisma.videoView.create({
    data: {
      id: crypto.randomUUID(),
      videoId,
      userId: session?.user?.id,
      watchTime: watchTime || 0
    }
  });

  // Update video view count
  await prisma.video.update({
    where: { id: videoId },
    data: {
      viewCount: { increment: 1 }
    }
  });

  return NextResponse.json(view);
}
