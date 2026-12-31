// Connection Notes - Add notes to connections
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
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
  const { note } = await req.json();

  if (!note) {
    return NextResponse.json(
        { error: 'Note required' },
        { status: 400 });
  }

  // Verify connection exists
  const connection = await prisma.connection.findFirst({
    where: {
      id: connectionId,
      OR: [
        { fromUserId: session.user.id },
        { toUserId: session.user.id }
      ]
    }
  });

  if (!connection) {
    return NextResponse.json(
        { error: 'Connection not found' },
        { status: 404 });
  }

  const connectionNote = await prisma.connectionNote.create({
    data: {
      id: crypto.randomUUID(),
      connectionId,
      userId: session.user.id,
      note
    }
  });

  return NextResponse.json(connectionNote);
}

export async function GET(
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

  const notes = await prisma.connectionNote.findMany({
    where: {
      connectionId,
      userId: session.user.id
    },

    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json(notes);
}
