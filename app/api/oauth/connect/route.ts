import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const provider = typeof body?.provider === 'string' ? body.provider.toLowerCase() : null;
  const accessToken =
    typeof body?.accessToken === 'string' && body.accessToken.trim().length > 0
      ? body.accessToken
      : `connected-${Date.now()}`;
  const refreshToken = typeof body?.refreshToken === 'string' ? body.refreshToken : null;
  const scope = typeof body?.scope === 'string' ? body.scope : null;
  const expiresAt = body?.expiresAt ? new Date(body.expiresAt) : null;

  if (!provider) {
    return NextResponse.json({ error: 'provider is required' }, { status: 400 });
  }

  const connection = await prisma.oAuthConnection.upsert({
    where: {
      userId_provider: {
        userId: session.user.id,
        provider,
      },
    },
    update: {
      accessToken,
      refreshToken,
      expiresAt,
      scope,
    },
    create: {
      userId: session.user.id,
      provider,
      accessToken,
      refreshToken,
      expiresAt,
      scope,
    },
  });

  return NextResponse.json({ success: true, connection });
}
