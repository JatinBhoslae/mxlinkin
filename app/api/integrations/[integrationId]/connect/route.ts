import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(
  _: Request,
  { params }: { params: Promise<{ integrationId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { integrationId } = await params;

  await prisma.crmIntegration.upsert({
    where: {
      userId_provider: {
        userId: session.user.id,
        provider: integrationId,
      },
    },
    create: {
      userId: session.user.id,
      provider: integrationId,
      credentials: {},
      isActive: true,
    },
    update: {
      isActive: true,
    },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ integrationId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { integrationId } = await params;

  await prisma.crmIntegration.updateMany({
    where: {
      userId: session.user.id,
      provider: integrationId,
    },
    data: {
      isActive: false,
    },
  });

  return NextResponse.json({ success: true });
}
