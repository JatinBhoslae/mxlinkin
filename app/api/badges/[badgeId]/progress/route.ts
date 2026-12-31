import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ badgeId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const { badgeId } = await params;

    const badge = await prisma.badge.findUnique({ where: { id: badgeId } });
    if (!badge) {
      return NextResponse.json({ error: 'Badge not found' }, { status: 404 });
    }

    const earned = await prisma.userBadge.findUnique({
      where: {
        userId_badgeId: {
          userId,
          badgeId,
        },
      },
      select: { id: true },
    });

    const completedSteps = earned ? ['Badge earned'] : ['Account created'];
    const remainingSteps = earned ? [] : ['Complete badge requirements'];

    return NextResponse.json({
      badgeId: badge.id,
      badgeName: badge.name,
      currentProgress: earned ? 100 : 0,
      requiredProgress: 100,
      nextMilestone: earned ? 'Completed' : 'Earn this badge',
      completedSteps,
      remainingSteps,
    });
  } catch (error) {
    console.error('Error fetching badge progress:', error);
    return NextResponse.json({ error: 'Failed to fetch progress' }, { status: 500 });
  }
}
