// Update/Delete Webhook Subscription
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

export async function PATCH(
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
    const body = await req.json().catch(() => ({}));

    const existing = await prisma.crmIntegration.findFirst({
      where: {
        id: subscriptionId,
        userId: session.user.id,
        provider: { startsWith: WEBHOOK_PROVIDER_PREFIX },
      },
    });

    if (!existing) {
      return NextResponse.json(
          { error: 'Webhook subscription not found' },
          { status: 404 });
    }

    const currentCredentials = (existing.credentials ?? {}) as Record<string, unknown>;
    const currentMappings = (existing.fieldMappings ?? {}) as Record<string, unknown>;

    const nextUrl = typeof body?.url === 'string' && body.url.trim().length > 0
      ? body.url.trim()
      : (typeof currentCredentials.url === 'string' ? currentCredentials.url : '');
    if (!nextUrl) {
      return NextResponse.json(
          { error: 'Webhook url is required' },
          { status: 400 });
    }
    const parsed = new URL(nextUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return NextResponse.json(
          { error: 'Webhook url must be http/https' },
          { status: 400 });
    }

    const nextEvents = Array.isArray(body?.events)
      ? normalizeEvents(body.events)
      : normalizeEvents(currentCredentials.events);
    if (nextEvents.length === 0) {
      return NextResponse.json(
          { error: 'At least one event is required' },
          { status: 400 });
    }

    const nextSecret = typeof body?.secret === 'string'
      ? body.secret.trim()
      : (typeof currentCredentials.secret === 'string' ? currentCredentials.secret : '');
    const nextDescription = typeof body?.description === 'string'
      ? body.description.trim()
      : (typeof currentMappings.description === 'string' ? currentMappings.description : '');
    const nextIsActive = typeof body?.isActive === 'boolean' ? body.isActive : existing.isActive;

    const updated = await prisma.crmIntegration.update({
      where: { id: existing.id },
      data: {
        isActive: nextIsActive,
        credentials: {
          ...currentCredentials,
          url: nextUrl,
          events: nextEvents,
          secret: nextSecret,
        },
        fieldMappings: {
          ...currentMappings,
          description: nextDescription,
          updatedVia: 'api',
        },
      }
    });

    await prisma.crmSyncLog.create({
      data: {
        userId: session.user.id,
        provider: updated.provider,
        externalId: updated.id,
        status: 'updated',
        direction: 'outbound',
        eventType: 'webhook.subscription.updated',
      }
    });

    return NextResponse.json({
      success: true,
      subscription: {
        id: updated.id,
        url: nextUrl,
        events: nextEvents,
        isActive: updated.isActive,
        secret: maskSecret(nextSecret),
        description: nextDescription || null,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      }
    });
  } catch (error) {
    console.error('Update webhook subscription error:', error);
    return NextResponse.json(
        { error: 'Failed to update webhook subscription' },
        { status: 500 });
  }
}

export async function DELETE(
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

    const existing = await prisma.crmIntegration.findFirst({
      where: {
        id: subscriptionId,
        userId: session.user.id,
        provider: { startsWith: WEBHOOK_PROVIDER_PREFIX },
      },
    });

    if (!existing) {
      return NextResponse.json(
          { error: 'Webhook subscription not found' },
          { status: 404 });
    }

    await prisma.crmIntegration.delete({
      where: { id: existing.id },
    });

    await prisma.crmSyncLog.create({
      data: {
        userId: session.user.id,
        provider: existing.provider,
        externalId: existing.id,
        status: 'deleted',
        direction: 'outbound',
        eventType: 'webhook.subscription.deleted',
      }
    });

    return NextResponse.json({
      success: true,
      deleted: true,
      subscriptionId: existing.id,
    });
  } catch (error) {
    console.error('Delete webhook subscription error:', error);
    return NextResponse.json(
        { error: 'Failed to delete webhook subscription' },
        { status: 500 });
  }
}