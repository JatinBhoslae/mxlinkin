import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ callId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { callId } = await params;
  await prisma.videoCallParticipant.updateMany({
    where: { callId, userId: session.user.id },
    data: { joinedAt: new Date() },
  });
  await prisma.videoCall.updateMany({ where: { id: callId }, data: { status: 'ACTIVE' } });

  return NextResponse.json({ success: true });
}
