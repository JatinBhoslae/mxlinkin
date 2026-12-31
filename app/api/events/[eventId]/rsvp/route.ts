// Event RSVP
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { eventId } = await params;
  const { status } = await req.json();

  if (!status || !['going', 'interested', 'not_going'].includes(status)) {
    return NextResponse.json(
        { error: 'Valid status required (going, interested, not_going)' },
        { status: 400 });
  }

  const event = await prisma.event.findUnique({
    where: { id: eventId },

    include: {
      _count: {
        select: {
          attendees: { where: { status: 'going' } }
        }
      }
    }
  });

  if (!event) {
    return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 });
  }

  // Check max attendees
  if (status === 'going' && event.maxAttendees && event._count.attendees >= event.maxAttendees) {
    return NextResponse.json(
        { error: 'Event is full' },
        { status: 400 });
  }

  // Upsert RSVP
  const rsvp = await prisma.eventAttendee.upsert({
    where: {
      eventId_userId: {
        eventId,
        userId: session.user.id
      }
    },
    create: {
      id: crypto.randomUUID(),
      eventId,
      userId: session.user.id,
      status
    },
    update: {
      status
    }
  });

  return NextResponse.json(rsvp);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { eventId } = await params;

  const rsvp = await prisma.eventAttendee.findUnique({
    where: {
      eventId_userId: {
        eventId,
        userId: session.user.id
      }
    }
  });

  return NextResponse.json(rsvp || { status: null });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { eventId } = await params;

  await prisma.eventAttendee.deleteMany({
    where: {
      eventId,
      userId: session.user.id
    }
  });

  return NextResponse.json({ success: true });
}
