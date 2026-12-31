import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ badgeId: string }> }
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    const { badgeId } = await params;
    const badge = await prisma.badge.findUnique({ where: { id: badgeId } });

    if (!badge) {
      return NextResponse.json({ error: 'Badge not found' }, { status: 404 });
    }

    const [totalEarned, userEarned] = await Promise.all([
      prisma.userBadge.count({ where: { badgeId } }),
      userId
        ? prisma.userBadge.findUnique({
            where: {
              userId_badgeId: {
                userId,
                badgeId,
              },
            },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

    return NextResponse.json({
      id: badge.id,
      name: badge.name,
      description: badge.description,
      iconUrl: badge.iconUrl,
      category: badge.badgeType.toLowerCase(),
      isEarned: !!userEarned,
      totalEarned,
      criteria: badge.requirements ? JSON.stringify(badge.requirements) : null,
      progressPercent: userEarned ? 100 : 0,
    });
  } catch (error) {
    console.error('Error fetching badge detail:', error);
    return NextResponse.json({ error: 'Failed to fetch badge' }, { status: 500 });
  }
}
