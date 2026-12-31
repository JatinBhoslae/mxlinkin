import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const message = typeof body?.message === 'string' ? body.message : undefined;

    const stream = await prisma.liveStream.findUnique({ where: { id }, select: { id: true } });
    if (!stream) {
      return NextResponse.json({ error: 'Stream not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      streamId: id,
      shareUrl: `/streams/${id}`,
      message,
    });
  } catch (error) {
    console.error('Error sharing stream:', error);
    return NextResponse.json({ error: 'Failed to share stream' }, { status: 500 });
  }
}
