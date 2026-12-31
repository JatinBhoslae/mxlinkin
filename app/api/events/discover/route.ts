// Event Discovery and Recommendations
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 50);

  // Get user's groups and interests
  const userGroups = await prisma.groupMember.findMany({
    where: { userId: session.user.id },
    select: { groupId: true }
  });

  const userProfile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    include: {
      skills: true,
      experiences: {
        where: { isCurrent: true },
        take: 1
      }
    }
  });

  const groupIds = userGroups.map(g => g.groupId);

  // Get upcoming events
  const upcomingEvents = await prisma.event.findMany({
    where: {
      startTime: { gte: new Date() }
    },
    include: {
      organizer: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: {
              photoUrl: true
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
    take: 100
  });

  const mappedUpcoming = upcomingEvents.map((e) => ({
    ...e,
    organizer: e.organizer
      ? {
          id: e.organizer.id,
          name: e.organizer.name,
          image: e.organizer.image || e.organizer.profile?.photoUrl || null,
        }
      : null,
  }));

  type NormalizedEvent = typeof mappedUpcoming[number];
  const recommendations: Array<{ event: NormalizedEvent; score: number; reasons: string[] }> = [];

  for (const event of mappedUpcoming) {
    let score = 0;
    const reasons: string[] = [];

    // Match by group
    if (event.groupId && groupIds.includes(event.groupId)) {
      score += 15;
      reasons.push('From your group');
    }

    // Match by industry/company
    if (userProfile?.experiences?.[0]?.company) {
      const company = userProfile.experiences[0].company.toLowerCase();
      if (event.description?.toLowerCase().includes(company) || event.title.toLowerCase().includes(company)) {
        score += 10;
        reasons.push('Related to your company');
      }
    }

    // Match by skills
    const userSkills = userProfile?.skills.map(s => s.name.toLowerCase()) || [];
    for (const skill of userSkills) {
      if (event.description?.toLowerCase().includes(skill) || event.title.toLowerCase().includes(skill)) {
        score += 5;
        reasons.push(`Matches your interest in ${skill}`);
        break;
      }
    }

    // Virtual events boost (easier to attend)
    if (event.eventType === 'virtual' || event.eventType === 'hybrid') {
      score += 3;
      reasons.push('Virtual event - attend from anywhere');
    }

    // Popular events
    if (event._count.attendees > 50) {
      score += 3;
      reasons.push('Highly popular event');
    }

    if (score > 0) {
      recommendations.push({ event, score, reasons });
    }
  }

  // If no scored recommendations, fall back to general upcoming events
  if (recommendations.length === 0 && mappedUpcoming.length > 0) {
    for (const event of mappedUpcoming) {
      recommendations.push({
        event,
        score: 1,
        reasons: ['Upcoming professional event'],
      });
    }
  }

  // Sort by score
  recommendations.sort((a, b) => b.score - a.score);

  const sliced = recommendations.slice(0, limit);
  const events = sliced.map(r => r.event);

  return NextResponse.json({
    events,
    recommendations: sliced
  });
}
