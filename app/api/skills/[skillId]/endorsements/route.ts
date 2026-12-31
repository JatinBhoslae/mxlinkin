import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ skillId: string }> },
) {
  const { skillId } = await params;
  const endorsements = await prisma.skillEndorsement.findMany({
    where: { skillId },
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
