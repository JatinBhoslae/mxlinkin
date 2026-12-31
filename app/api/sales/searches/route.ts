// Saved Searches - Sales Navigator
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body?.name) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 });
  }

  const filters = body.filters && typeof body.filters === 'object' ? body.filters : {};

  const search = await prisma.salesSearch.create({
    data: {
      userId: session.user.id,
      name: body.name,
      filters,
    },
  });

  return NextResponse.json({ success: true, data: search }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const parsedLimit = Number.parseInt(searchParams.get('limit') || '20', 10);
  const parsedOffset = Number.parseInt(searchParams.get('offset') || '0', 10);

  const limit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(parsedLimit, 100))
    : 20;
  const offset = Number.isFinite(parsedOffset)
    ? Math.max(parsedOffset, 0)
    : 0;

  const [searches, total] = await Promise.all([
    prisma.salesSearch.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.salesSearch.count({ where: { userId: session.user.id } }),
  ]);

  return NextResponse.json(
    {
      searches,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    },
    { status: 200 }
  );
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const searchId = searchParams.get('searchId');
  if (!searchId) {
    return NextResponse.json({ error: 'searchId required' }, { status: 400 });
  }

  const existing = await prisma.salesSearch.findFirst({
    where: { id: searchId, userId: session.user.id },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Search not found' }, { status: 404 });
  }

  await prisma.salesSearch.delete({ where: { id: searchId } });

  return NextResponse.json({ success: true });
}