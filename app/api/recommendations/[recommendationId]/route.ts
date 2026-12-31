// Accept/Reject/Delete Recommendation
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ recommendationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { recommendationId } = await params;
  const body = await req.json().catch(() => ({}));

  const recommendation = await prisma.recommendation.findUnique({
    where: { id: recommendationId },
  });

  if (!recommendation) {
    return NextResponse.json({ error: 'Recommendation not found' }, { status: 404 });
  }

  // Only the receiver or giver can update
  if (recommendation.receiverId !== session.user.id && recommendation.giverId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const updateData: Record<string, unknown> = {};
  if (body.title) updateData.title = body.title;
  if (body.content) updateData.content = body.content;
  if (body.relationship !== undefined) updateData.relationship = body.relationship;

  const updated = await prisma.recommendation.update({
    where: { id: recommendationId },
    data: updateData,
    include: { giver: { select: { id: true, name: true, image: true } }, receiver: { select: { id: true, name: true, image: true } } },
  });

  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ recommendationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { recommendationId } = await params;

  const recommendation = await prisma.recommendation.findUnique({
    where: { id: recommendationId },
  });

  if (!recommendation) {
    return NextResponse.json({ error: 'Recommendation not found' }, { status: 404 });
  }

  // Only the receiver or giver can delete
  if (recommendation.receiverId !== session.user.id && recommendation.giverId !== session.user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await prisma.recommendation.delete({ where: { id: recommendationId } });

  return NextResponse.json({ success: true, message: 'Recommendation deleted' });
}