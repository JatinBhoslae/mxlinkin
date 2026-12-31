// Update/Delete Saved Search
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchId } = await params;
  const body = await req.json().catch(() => ({}));

  const existing = await prisma.salesSearch.findUnique({ where: { id: searchId } });
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (body.name) updateData.name = body.name;
  if (body.filters) updateData.filters = body.filters;

  const updated = await prisma.salesSearch.update({
    where: { id: searchId },
    data: updateData,
  });

  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchId } = await params;

  const existing = await prisma.salesSearch.findUnique({ where: { id: searchId } });
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await prisma.salesSearch.delete({ where: { id: searchId } });

  return NextResponse.json({ success: true, message: 'Search deleted' });
}