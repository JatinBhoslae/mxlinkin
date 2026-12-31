import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sessions = await prisma.session.findMany({
    where: { userId: session.user.id },
    orderBy: { expires: 'desc' },
  });

  const active = sessions.map((item) => ({
    id: item.id,
    deviceName: 'Active Session',
    location: null,
    ipAddress: null,
    lastActive: item.expires,
    isCurrent: false,
  }));

  return NextResponse.json(active);
}
