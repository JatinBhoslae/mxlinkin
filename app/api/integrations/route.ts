import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [oauthConnections, calendarSyncs] = await Promise.all([
    prisma.oAuthConnection.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        provider: true,
        scope: true,
        expiresAt: true,
        updatedAt: true,
      },
    }),
    prisma.calendarSync.findMany({
      where: { userId: session.user.id },
      orderBy: { syncedAt: 'desc' },
      select: {
        id: true,
        provider: true,
        eventId: true,
        externalEventId: true,
        syncedAt: true,
      },
    }),
  ]);

  const oauthIntegrations = oauthConnections.map((connection) => ({
    id: connection.id,
    name: connection.provider.charAt(0).toUpperCase() + connection.provider.slice(1),
    category: 'oauth',
    isConnected: true,
    connectedAt: connection.updatedAt,
  }));

  const calendarIntegrations = calendarSyncs.map((sync) => ({
    id: sync.id,
    name: sync.provider.charAt(0).toUpperCase() + sync.provider.slice(1),
    category: 'calendar',
    isConnected: true,
    connectedAt: sync.syncedAt,
  }));

  return NextResponse.json([...oauthIntegrations, ...calendarIntegrations]);
}
