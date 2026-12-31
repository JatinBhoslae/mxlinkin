// Live Workshops - Real-time virtual workshop hosting
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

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
    scheduledFor,
    duration,
    maxAttendees,
    price,
    category,
    tags,
    isRecorded
  } = await req.json();

  if (!title || !scheduledFor || !duration) {
    return NextResponse.json(
        { error: 'Title, scheduled time, and duration required' },
        { status: 400 }
      );
  }

  const scheduledDate = new Date(scheduledFor);
  if (scheduledDate <= new Date()) {
    return NextResponse.json(
        { error: 'Workshop must be scheduled in the future' },
        { status: 400 }
      );
  }

  const workshop = await prisma.liveWorkshop.create({
    data: {
      id: crypto.randomUUID(),
      hostId: session.user.id,
      title,
      description,
      scheduledFor: scheduledDate,
      duration,
      maxAttendees: maxAttendees || 100,
      price: price || 0,
      category,
      tags: tags || [],
      isRecorded: isRecorded || false,
      status: 'SCHEDULED'
    }
  });

  return NextResponse.json(workshop);
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const category = searchParams.get('category');
  const myWorkshops = searchParams.get('myWorkshops') === 'true';

  const workshops = await prisma.liveWorkshop.findMany({
    where: {
      ...(status && { status: status as any }),
      ...(category && { category }),
      ...(myWorkshops && { hostId: session.user.id })
    },
    include: {
      host: {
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
      _count: {
        select: {
          attendees: true
        }
      }
    },
    orderBy: { scheduledFor: 'asc' }
  });

  return NextResponse.json(workshops);
}
