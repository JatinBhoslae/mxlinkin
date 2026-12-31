// QA remediation: event scheduling date checks.
import { validDateRange } from '@/lib/qa-validation'
// Event Details, Update, Delete
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ eventId: string }> },
) {
  const { eventId } = await params;

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      organizer: {
        select: {
          id: true,
          name: true,
          profile: {
            select: {
              photoUrl: true,
              headline: true
            }
          }
        }
      },
      attendees: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              profile: {
                select: {
                  photoUrl: true,
                  headline: true
                }
              }
            }
          }
        }
      },
      _count: {
        select: {
          attendees: true
        }
      }
    }
  });

  if (!event) {
    return NextResponse.json(
      { error: 'Event not found' },
      { status: 404 }
    );
  }

  return NextResponse.json(event);
}

// QA remediation (PATCH): event scheduling date checks.
export async function PATCH(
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
  const updates = await req.json();

  const event = await prisma.event.findUnique({
    where: { id: eventId }
  });

  if (!event) {
    return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 });
  }

  if (event.organizerId !== session.user.id) {
    return NextResponse.json(
        { error: 'Only organizer can update event' },
        { status: 403 });
  }

  if (!validDateRange(updates.startDate ?? event.startTime, updates.endDate ?? event.endTime, true) || (updates.startDate && Date.parse(updates.startDate) <= Date.now())) return NextResponse.json({ error: 'Choose a valid start and end time.' }, { status: 400 });
  const updated = await prisma.event.update({
    where: { id: eventId },
    data: {
      title: updates.title || event.title,
      startTime: updates.startDate ? new Date(updates.startDate) : event.startTime,
      endTime: updates.endDate ? new Date(updates.endDate) : event.endTime,
      location: updates.location !== undefined ? updates.location : event.location,
      eventType: updates.isVirtual !== undefined ? (updates.isVirtual ? 'virtual' : 'physical') : event.eventType,
      virtualLink: updates.virtualLink !== undefined ? updates.virtualLink : event.virtualLink,
      maxAttendees: updates.maxAttendees !== undefined ? updates.maxAttendees : event.maxAttendees
    }
  });

  return NextResponse.json(updated);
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

  const event = await prisma.event.findUnique({
    where: { id: eventId }
  });

  if (!event) {
    return NextResponse.json(
        { error: 'Event not found' },
        { status: 404 });
  }

  if (event.organizerId !== session.user.id) {
    return NextResponse.json(
        { error: 'Only organizer can delete event' },
        { status: 403 });
  }

  await prisma.event.delete({
    where: { id: eventId }
  });

  return NextResponse.json({ success: true });
}
