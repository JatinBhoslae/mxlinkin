import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

const ALLOWED_TIERS = new Set(['FREE', 'PREMIUM', 'BUSINESS', 'SALES_NAVIGATOR', 'RECRUITER_LITE']);

function normalizeTier(value: string): string {
  const normalized = value.trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (normalized === 'SALESNAVIGATOR') return 'SALES_NAVIGATOR';
  if (normalized === 'RECRUITERLITE') return 'RECRUITER_LITE';
  return normalized;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const requestedTierRaw =
    typeof body?.tier === 'string'
      ? body.tier
      : typeof body?.plan === 'string'
        ? body.plan
        : typeof body?.planName === 'string'
          ? body.planName
          : null;
  const tier = typeof requestedTierRaw === 'string' ? normalizeTier(requestedTierRaw) : null;

  if (!tier || !ALLOWED_TIERS.has(tier)) {
    return NextResponse.json({ error: 'Valid tier is required' }, { status: 400 });
  }

  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  const subscription = await prisma.subscription.upsert({
    where: { userId: session.user.id },
    update: {
      tier: tier as any,
      status: 'ACTIVE',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
      canceledAt: null,
    },
    create: {
      userId: session.user.id,
      tier: tier as any,
      status: 'ACTIVE',
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: false,
    },
  });

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      premiumTier: tier as any,
      premiumExpiresAt: periodEnd,
    },
  });

  return NextResponse.json({ success: true, subscription });
}
