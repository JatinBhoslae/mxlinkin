// IP Ban Management
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 });
  }

  // Check if user is admin
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true }
  });

  if (!user?.isAdmin) {
    return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 });
  }

  const { ipAddress, reason, expiresAt, isPermanent } = await req.json();

  if (!ipAddress) {
    return NextResponse.json(
        { error: 'IP address required' },
        { status: 400 });
  }

  // Create IP ban in database
  const ban = await prisma.ipBan.create({
    data: {
      ipAddress,
      reason: reason || 'No reason provided',
      bannedById: session.user.id,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isPermanent: isPermanent || false
    },
    include: {
      bannedBy: {
        select: { id: true, name: true, email: true }
      }
    }
  });

  return NextResponse.json(ban);
}

export async function GET(req: NextRequest) {
  const session = await auth();
  
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 });
  }

  // Check if user is admin
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true }
  });

  if (!user?.isAdmin) {
    return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get('activeOnly') === 'true';

  // Get IP bans from database
  const where = activeOnly ? {
    OR: [
      { isPermanent: true },
      { expiresAt: { gt: new Date() } }
    ]
  } : undefined;

  const bans = await prisma.ipBan.findMany({
    where,
    include: {
      bannedBy: {
        select: { id: true, name: true, email: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json(bans);
}
