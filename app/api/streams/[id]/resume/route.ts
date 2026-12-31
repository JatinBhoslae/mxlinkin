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

    return NextResponse.json({ success: true, streamId: id, status: 'live' });
  } catch (error) {
    console.error('Error resuming stream:', error);
    return NextResponse.json({ error: 'Failed to resume stream' }, { status: 500 });
  }
}
