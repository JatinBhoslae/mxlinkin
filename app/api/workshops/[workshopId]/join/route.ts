// Join/Leave Workshop
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ workshopId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { workshopId } = await params;

  const workshop = await prisma.liveWorkshop.findUnique({
    where: { id: workshopId },
    include: {
      _count: {
        select: {
          attendees: true
        }
      }
    }
  });

  if (!workshop) {
    return NextResponse.json(
        { error: 'Workshop not found' },
        { status: 404 });
  }

  if (workshop.status === 'COMPLETED' || workshop.status === 'CANCELLED') {
    return NextResponse.json(
        { error: 'Cannot join completed or cancelled workshop' },
        { status: 400 }
      );
  }

  if (workshop._count.attendees >= workshop.maxAttendees) {
    return NextResponse.json(
        { error: 'Workshop is full' },
        { status: 400 });
  }

  // Check if already joined
  const existingAttendee = await prisma.workshopAttendee.findUnique({
    where: {
      workshopId_userId: {
        workshopId,
        userId: session.user.id
      }
    }
  });

  if (existingAttendee) {
    return NextResponse.json(
        { error: 'Already registered' },
        { status: 400 });
  }

  const attendee = await prisma.workshopAttendee.create({
    data: {
      workshopId,
      userId: session.user.id
    }
  });

  // Send notification to host
  await prisma.notification.create({
    data: {
      id: crypto.randomUUID(),
      userId: workshop.hostId,
      type: 'COURSE_STARTED', // Reusing existing type,
       data: {
         message: `${session.user.name} registered for your workshop "${workshop.title}"`,
         workshopId
       }
    }
  });

  return NextResponse.json({ success: true, attendee });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ workshopId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { workshopId } = await params;

  await prisma.workshopAttendee.delete({
    where: {
      workshopId_userId: {
        workshopId,
        userId: session.user.id
      }
    }
  });

  return NextResponse.json({ success: true });
}
