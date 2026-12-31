// Referral Requests API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { id: jobId } = await params;
  const body = await req.json().catch(() => ({}));

  // Check for duplicate request
  const existing = await prisma.referralRequest.findFirst({
    where: { jobId, requesterId: session.user.id, status: 'PENDING' },
  });
  if (existing) {
    return NextResponse.json({ error: 'Referral request already pending' }, { status: 409 });
  }

  const referral = await prisma.referralRequest.create({
    data: {
      jobId,
      requesterId: session.user.id,
      referrerId: body.referrerId || null,
      message: body.message || null,
      status: 'PENDING',
    },
    include: { requester: { select: { id: true, name: true, image: true } } },
  });

  return NextResponse.json({ success: true, data: referral }, { status: 201 });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { id: jobId } = await params;

  try {
    const referrals = await prisma.referralRequest.findMany({
      where: { jobId },
      orderBy: { createdAt: 'desc' },
      include: { requester: { select: { id: true, name: true, image: true } } },
    });

    return NextResponse.json({ success: true, data: referrals });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
