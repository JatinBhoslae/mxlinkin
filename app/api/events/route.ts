// QA remediation: event scheduling date checks.
import { validDateRange } from '@/lib/qa-validation'
// Events - Create and List
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import type { Prisma } from '@prisma/client';

// QA remediation (POST): event scheduling date checks.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const {
    title,
    description,
    eventType,
    startDate,
    endDate,
    location,
    virtualLink,
    coverImage,
    maxAttendees,
    groupId,
    companyId
  } = await req.json();

  if (!title || !startDate || !eventType) {
    return NextResponse.json(
        { error: 'Title, start date, and event type required' },
        { status: 400 });
  }

  if (!endDate || !validDateRange(startDate, endDate, true) || Date.parse(startDate) <= Date.now()) return NextResponse.json({ error: 'Choose a future start time and a later end time.' }, { status: 400 });
  const startTimeDate = new Date(startDate);
  const trimmedTitle = typeof title === 'string' ? title.trim() : '';

  // Server-side Idempotency / Deduplication check:
  // If this organizer created an event with the exact same title and start time within the last 15 seconds,
  // return the existing event instead of creating a duplicate database record.
  const fifteenSecondsAgo = new Date(Date.now() - 15 * 1000);
  const existingRecentEvent = await prisma.event.findFirst({
    where: {
      organizerId: session.user.id,
      title: trimmedTitle,
      startTime: startTimeDate,
      createdAt: { gte: fifteenSecondsAgo }
    }
  });

  if (existingRecentEvent) {
    return NextResponse.json(existingRecentEvent);
  }

  if (coverImage != null) {
    const upload = typeof coverImage === 'string' && coverImage.startsWith('/uploads/images/')
      ? await prisma.upload.findFirst({
          where: { filepath: coverImage, userId: session.user.id, fileType: 'image' },
          select: { id: true },
        })
      : null;
    if (!upload) {
      return NextResponse.json({ error: 'Invalid event cover image' }, { status: 400 });
    }
  }

  const event = await prisma.event.create({
    data: {
      id: crypto.randomUUID(),
      organizerId: session.user.id,
      title: trimmedTitle,
      description,
      eventType,
      startTime: startTimeDate,
      endTime: endDate ? new Date(endDate) : startTimeDate,
      location,
      virtualLink,
      coverImage,
      maxAttendees,
      groupId,
      companyId
    }
  });

  return NextResponse.json(event);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 50);
  const skip = (page - 1) * limit;
  const eventType = searchParams.get('eventType');
  const groupId = searchParams.get('groupId');
  const companyId = searchParams.get('companyId');
  const upcoming = searchParams.get('upcoming') === 'true';
  const past = searchParams.get('past') === 'true';

  const where: Prisma.EventWhereInput = {};

  if (eventType) {
    where.eventType = eventType;
  }

  if (groupId) {
    where.groupId = groupId;
  }

  if (companyId) {
    where.companyId = companyId;
  }

  if (upcoming) {
    where.startTime = { gte: new Date() };
  } else if (past) {
    where.startTime = { lt: new Date() };
  }

  const events = await prisma.event.findMany({
    where,
    skip,
    take: limit,
    orderBy: { startTime: past ? 'desc' : 'asc' },
    include: {
      organizer: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: {
              photoUrl: true,
              headline: true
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

  const total = await prisma.event.count({ where });

  const mappedEvents = events.map((e) => ({
    ...e,
    organizer: e.organizer
      ? {
          id: e.organizer.id,
          name: e.organizer.name,
          image: e.organizer.image || e.organizer.profile?.photoUrl || null,
        }
      : null,
  }));

  return NextResponse.json({
    events: mappedEvents,
    total,
    page,
    limit,
    hasMore: skip + events.length < total
  });
}
