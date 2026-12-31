import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const surveys = await prisma.survey.findMany({
    where: { creatorId: session.user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      creator: { select: { id: true, name: true } },
      _count: { select: { responses: true } },
    },
  });

  return NextResponse.json(surveys);
}
