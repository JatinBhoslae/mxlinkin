// API Keys Management for Developers
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { randomBytes } from 'crypto';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { name, scopes, expiresAt } = await req.json();

  if (!name) {
    return NextResponse.json(
        { error: 'Name required' },
        { status: 400 });
  }

  // Generate API key
  const key = `lnkd_${randomBytes(32).toString('hex')}`;

  const apiKey = await prisma.apiKey.create({
    data: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      name,
      key,
      scopes: scopes ? JSON.stringify(scopes) : undefined,
      expiresAt: expiresAt ? new Date(expiresAt) : null
    }
  });

  return NextResponse.json({
    ...apiKey,
    scopes: apiKey.scopes ? JSON.parse(apiKey.scopes as string) : null
  });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const apiKeys = await prisma.apiKey.findMany({
    where: { userId: session.user.id },

    select: {
      id: true,
      key: true,
      scopes: true,
      expiresAt: true,
      lastUsed: true,
      createdAt: true
    },

    orderBy: { createdAt: 'desc' }
  });

  return NextResponse.json(apiKeys.map(k => ({
    ...k,
    scopes: k.scopes ? JSON.parse(k.scopes as string) : null
  })));
}
