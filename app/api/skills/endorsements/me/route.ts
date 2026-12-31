import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const endorsements = await prisma.skillEndorsement.findMany({
    where: { endorserId: session.user.id },
    include: {
      endorser: { select: { id: true, name: true } },
      skill: {
        include: {
          profile: { select: { userId: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(
    endorsements.map((endorsement) => ({
      id: endorsement.id,
      skillId: endorsement.skillId,
      endorsedUserId: endorsement.skill.profile.userId,
      endorsedByUserId: endorsement.endorserId,
      endorsedByName: endorsement.endorser.name ?? 'Unknown',
      endorsedByAvatar: null,
      endorsedByTitle: null,
      createdAt: endorsement.createdAt,
    })),
  );
}
