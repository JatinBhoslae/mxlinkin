import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

const PLAN_LABELS: Record<string, string> = {
  FREE: 'Free',
  PREMIUM: 'Premium',
  BUSINESS: 'Business',
  SALES_NAVIGATOR: 'Sales Navigator',
  RECRUITER_LITE: 'Recruiter Lite',
};

const PLAN_MONTHLY_PRICE: Record<string, number> = {
  FREE: 0,
  PREMIUM: 39,
  BUSINESS: 69,
  SALES_NAVIGATOR: 99,
  RECRUITER_LITE: 149,
};

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const subscription = await prisma.subscription.findUnique({
    where: { userId: session.user.id },
    select: {
      id: true,
      tier: true,
      status: true,
      currentPeriodStart: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
      canceledAt: true,
      updatedAt: true,
    },
  });

  if (!subscription) {
    return NextResponse.json({
      id: 'free-plan',
      planName: PLAN_LABELS.FREE,
      monthlyPrice: PLAN_MONTHLY_PRICE.FREE,
      currency: 'USD',
      nextBillingDate: new Date().toISOString(),
      isActive: true,
      billingCycle: 'monthly',
    });
  }

  const tierKey = String(subscription.tier ?? 'FREE').toUpperCase();
  const payload = {
    id: subscription.id,
    planName: PLAN_LABELS[tierKey] ?? PLAN_LABELS.FREE,
    monthlyPrice: PLAN_MONTHLY_PRICE[tierKey] ?? PLAN_MONTHLY_PRICE.FREE,
    currency: 'USD',
    nextBillingDate: (subscription.currentPeriodEnd ?? subscription.updatedAt).toISOString(),
    isActive: subscription.status === 'ACTIVE',
    billingCycle: 'monthly',
  };

  return NextResponse.json(payload);
}
