// Team Notes for Leads - Sales Navigator
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { leadId } = await params;
  const body = await req.json().catch(() => null);
  if (!body?.content) {
    return NextResponse.json({ error: 'content is required' }, { status: 400 });
  }

  const note = await prisma.salesNote.create({
    data: {
      leadId,
      userId: session.user.id,
      content: body.content,
    },
    include: { user: { select: { id: true, name: true, image: true } } },
  });

  return NextResponse.json({ success: true, data: note }, { status: 201 });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { leadId } = await params;

  const notes = await prisma.salesNote.findMany({
    where: { leadId },
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { id: true, name: true, image: true } } },
  });

  return NextResponse.json(notes, { status: 200 });
}