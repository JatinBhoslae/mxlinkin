import { auth } from '@/lib/api-auth';
import { NextRequest, NextResponse } from 'next/server';

const defaultConsent = {
  dataProcessing: true,
  personalizedAds: true,
  marketingEmails: true,
  analyticsTracking: true,
  updatedAt: null,
};

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json(defaultConsent);
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  return NextResponse.json({ ...defaultConsent, ...body, updatedAt: new Date().toISOString() });
}
