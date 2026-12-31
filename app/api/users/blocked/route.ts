// Block/Unblock Users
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

  const body = await req.json().catch(() => null);
  if (!body?.blockedUserId) {
    return NextResponse.json({ error: 'blockedUserId is required' }, { status: 400 });
  }

  if (body.blockedUserId === session.user.id) {
    return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400 });
  }

  // Check if already blocked
  const existing = await prisma.blockedUser.findUnique({
    where: {
      blockerId_blockedUserId: {
        blockerId: session.user.id,
        blockedUserId: body.blockedUserId,
      },
    },
  });

  if (existing) {
    // Unblock
    await prisma.blockedUser.delete({ where: { id: existing.id } });
    return NextResponse.json({ success: true, action: 'unblocked' });
  }

  // Block
  const block = await prisma.blockedUser.create({
    data: {
      blockerId: session.user.id,
      blockedUserId: body.blockedUserId,
      reason: body.reason || null,
    },
  });

  return NextResponse.json({ success: true, action: 'blocked', data: block }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const blockedUsers = await prisma.blockedUser.findMany({
    where: { blockerId: session.user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json(blockedUsers, { status: 200 });
}