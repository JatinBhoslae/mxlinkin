// Webhook Delivery Logs
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

const WEBHOOK_PROVIDER_PREFIX = 'webhook:';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ subscriptionId: string }> },
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const { subscriptionId } = await params;
    const { searchParams } = new URL(req.url);
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '50', 10), 1), 100);

    const subscription = await prisma.crmIntegration.findFirst({
      where: {
        id: subscriptionId,
        userId: session.user.id,
        provider: { startsWith: WEBHOOK_PROVIDER_PREFIX },
      },
      select: {
        id: true,
        provider: true,
      },
    });

    if (!subscription) {
      return NextResponse.json(
          { error: 'Webhook subscription not found' },
          { status: 404 });
    }

    const [total, logs] = await Promise.all([
      prisma.crmSyncLog.count({
        where: {
          userId: session.user.id,
          provider: subscription.provider,
        },
      }),
      prisma.crmSyncLog.findMany({
        where: {
          userId: session.user.id,
          provider: subscription.provider,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const deliveries = logs.map((log) => ({
      id: log.id,
      subscriptionId: subscription.id,
      eventType: log.eventType,
      status: log.status,
      direction: log.direction,
      externalId: log.externalId,
      error: log.error,
      createdAt: log.createdAt,
    }));

    return NextResponse.json({
      deliveries,
      total,
      page,
      limit,
      hasMore: page * limit < total,
    });
  } catch (error) {
    console.error('List webhook deliveries error:', error);
    return NextResponse.json(
        { error: 'Failed to list webhook deliveries' },
        { status: 500 });
  }
}