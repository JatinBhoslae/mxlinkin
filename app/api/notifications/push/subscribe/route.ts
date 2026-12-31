// Push Notification Subscription Management
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { subscription, deviceInfo } = await req.json();

  if (!subscription) {
    return NextResponse.json(
        { error: 'Subscription required' },
        { status: 400 });
  }

  if (typeof subscription.endpoint !== 'string' || !subscription.keys?.p256dh || !subscription.keys?.auth) return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });

  const pushSubscription = await prisma.pushSubscription.upsert({
    where: { endpoint: subscription.endpoint },
    update: { userId: session.user.id, keys: subscription.keys, deviceInfo },
    create: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      deviceInfo
    }
  });

  return NextResponse.json({
    success: true,
    subscriptionId: pushSubscription.id
  });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId: session.user.id },

    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json(subscriptions);
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { endpoint } = await req.json();

  if (!endpoint) {
    return NextResponse.json(
        { error: 'Endpoint required' },
        { status: 400 });
  }

  await prisma.pushSubscription.deleteMany({
    where: {
      userId: session.user.id,
      endpoint
    }
  });

  return NextResponse.json({ success: true });
}
