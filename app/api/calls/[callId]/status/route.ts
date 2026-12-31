import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ callId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { callId } = await params;
  const call = await prisma.videoCall.findFirst({
    where: {
      id: callId,
      participants: { some: { userId: session.user.id } },
    },
    select: { status: true },
  });

  if (!call) {
    return NextResponse.json({ error: 'Call not found' }, { status: 404 });
  }

  const status = call.status === 'ACTIVE' ? 'active' : call.status === 'SCHEDULED' ? 'incoming' : 'ended';
  return NextResponse.json({ status });
}
