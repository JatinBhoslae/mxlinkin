// Disconnect OAuth Provider
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ connectionId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { connectionId } = await params;

  const connection = await prisma.oAuthConnection.findUnique({
    where: { id: connectionId }
  });

  if (!connection || connection.userId !== session.user.id) {
    return NextResponse.json(
        { error: 'Connection not found' },
        { status: 404 });
  }

  await prisma.oAuthConnection.delete({
    where: { id: connectionId }
  });

  return NextResponse.json({ success: true });
}
