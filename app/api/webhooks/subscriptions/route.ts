// Webhook Subscriptions
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

const WEBHOOK_PROVIDER_PREFIX = 'webhook:';

function normalizeEvents(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((eventName) => (typeof eventName === 'string' ? eventName.trim() : ''))
    .filter((eventName) => eventName.length > 0);
}

function maskSecret(secret?: string | null) {
  if (!secret) return null;
  if (secret.length <= 8) return '********';
  return `${secret.slice(0, 4)}********${secret.slice(-2)}`;
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const url = typeof body?.url === 'string' ? body.url.trim() : '';
    const events = normalizeEvents(body?.events);
    const secret = typeof body?.secret === 'string' ? body.secret.trim() : '';
    const isActive = typeof body?.isActive === 'boolean' ? body.isActive : true;
    const description = typeof body?.description === 'string' ? body.description.trim() : '';

    if (!url) {
      return NextResponse.json(
          { error: 'Webhook url is required' },
          { status: 400 });
    }

    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return NextResponse.json(
          { error: 'Webhook url must be http/https' },
          { status: 400 });
    }

    if (events.length === 0) {
      return NextResponse.json(
          { error: 'At least one event is required' },
          { status: 400 });
    }

    const provider = `${WEBHOOK_PROVIDER_PREFIX}${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 10)}`;

    const created = await prisma.crmIntegration.create({
      data: {
        userId: session.user.id,
        provider,
        credentials: {
          url,
          events,
          secret,
        },
        fieldMappings: {
          description,
          createdVia: 'api',
        },
        isActive,
      }
    });

    await prisma.crmSyncLog.create({
      data: {
        userId: session.user.id,
        provider,
        externalId: created.id,
        status: 'created',
        direction: 'outbound',
        eventType: 'webhook.subscription.created',
      }
    });

    return NextResponse.json({
      success: true,
      subscription: {
        id: created.id,
        url,
        events,
        isActive: created.isActive,
        secret: maskSecret(secret),
        description: description || null,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Create webhook subscription error:', error);
    return NextResponse.json(
        { error: 'Failed to create webhook subscription' },
        { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 });
    }

    const subscriptions = await prisma.crmIntegration.findMany({
      where: {
        userId: session.user.id,
        provider: { startsWith: WEBHOOK_PROVIDER_PREFIX },
      },
      orderBy: { createdAt: 'desc' },
    });

    const items = subscriptions.map((subscription) => {
      const credentials = (subscription.credentials ?? {}) as Record<string, unknown>;
      const fieldMappings = (subscription.fieldMappings ?? {}) as Record<string, unknown>;
      const events = normalizeEvents(credentials.events);
      const rawSecret = typeof credentials.secret === 'string' ? credentials.secret : null;
      const rawUrl = typeof credentials.url === 'string' ? credentials.url : '';
      const rawDescription = typeof fieldMappings.description === 'string' ? fieldMappings.description : null;

      return {
        id: subscription.id,
        url: rawUrl,
        events,
        isActive: subscription.isActive,
        secret: maskSecret(rawSecret),
        description: rawDescription,
        createdAt: subscription.createdAt,
        updatedAt: subscription.updatedAt,
      };
    });

    return NextResponse.json(items, { status: 200 });
  } catch (error) {
    console.error('List webhook subscriptions error:', error);
    return NextResponse.json(
        { error: 'Failed to list webhook subscriptions' },
        { status: 500 });
  }
}