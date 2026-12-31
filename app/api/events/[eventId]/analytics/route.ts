// Event Analytics for Organizers
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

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
        { error: 'Only organizer can view analytics' },
        { status: 403 });
  }

  // Get attendee stats
  const attendeeStats = await prisma.eventAttendee.groupBy({
    by: ['status'],
    where: { eventId },
    _count: true
  });

  const stats = {
    going: 0,
    interested: 0,
    not_going: 0
  };

  attendeeStats.forEach(stat => {
    stats[stat.status as keyof typeof stats] = stat._count;
  });

  // Get attendee demographics
  const attendees = await prisma.eventAttendee.findMany({
    where: { eventId, status: 'going' },

    include: {
      user: {
        select: {
          profile: {
            select: {
              location: true,
              experiences: {
                where: { isCurrent: true },
                select: {
                  company: true
                },
                take: 1
              }
            }
          }
        }
      }
    }
  });

  // Aggregate by location
  const locationBreakdown: Record<string, number> = {};
  const companyBreakdown: Record<string, number> = {};

  attendees.forEach(attendee => {
    const location = attendee.user.profile?.location || 'Unknown';
    locationBreakdown[location] = (locationBreakdown[location] || 0) + 1;

    const company = attendee.user.profile?.experiences?.[0]?.company || 'Unknown';
    companyBreakdown[company] = (companyBreakdown[company] || 0) + 1;
  });

  return NextResponse.json({
    event,
    stats,
    totalAttendees: stats.going + stats.interested,
    demographics: {
      byLocation: locationBreakdown,
      byCompany: companyBreakdown
    }
  });
}
