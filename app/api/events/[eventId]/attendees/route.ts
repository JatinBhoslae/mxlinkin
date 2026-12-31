import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { eventId } = await params;
  const attendees = await prisma.eventAttendee.findMany({
    where: { eventId },
    include: { user: { select: { id: true, name: true, image: true } } },
    take: 200,
  });
  return NextResponse.json(attendees.map((item) => item.user));
}
