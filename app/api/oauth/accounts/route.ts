import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [accounts, user] = await Promise.all([
    prisma.oAuthConnection.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { email: true, name: true },
    }),
  ]);

  const response = accounts.map((account) => ({
    id: account.id,
    provider:
      account.provider === 'google' ||
      account.provider === 'apple' ||
      account.provider === 'microsoft' ||
      account.provider === 'github'
        ? account.provider
        : 'google',
    email: user?.email ?? '',
    displayName: user?.name ?? null,
    linkedAt: account.createdAt,
  }));

  return NextResponse.json(response);
}
