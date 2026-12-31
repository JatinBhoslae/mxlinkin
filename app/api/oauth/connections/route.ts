// OAuth Connections Management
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

  const { provider, accessToken, refreshToken, expiresAt } = await req.json();

  if (!provider || !accessToken) {
    return NextResponse.json(
        { error: 'Provider and access token required' },
        { status: 400 });
  }

  // Check if connection already exists
  const existing = await prisma.oAuthConnection.findFirst({
    where: {
      userId: session.user.id,
      provider
    }
  });

  if (existing) {
    // Update existing connection
    const updated = await prisma.oAuthConnection.update({
      where: { id: existing.id },
      data: {
        accessToken,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      }
    });
    return NextResponse.json(updated);
  }

  const connection = await prisma.oAuthConnection.create({
    data: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      provider,
      accessToken,
      refreshToken,
      expiresAt: expiresAt ? new Date(expiresAt) : null
    }
  });

  return NextResponse.json(connection);
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const connections = await prisma.oAuthConnection.findMany({
    where: { userId: session.user.id },
    select: {
      id: true,
      expiresAt: true,
      createdAt: true,
      // Don't expose tokens
    }
  });

  return NextResponse.json(connections);
}
