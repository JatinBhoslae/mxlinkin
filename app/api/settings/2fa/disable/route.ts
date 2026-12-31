import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { twoFactorEnabled: false },
  });

  return NextResponse.json({ success: true, twoFactorEnabled: false });
}
