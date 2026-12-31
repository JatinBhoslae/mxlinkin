// Lead Tagging System - Sales Navigator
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
  if (!body?.name) {
    return NextResponse.json({ error: 'tag name is required' }, { status: 400 });
  }

  // Upsert the tag itself
  const tag = await prisma.salesTag.upsert({
    where: { userId_name: { userId: session.user.id, name: body.name } },
    create: { userId: session.user.id, name: body.name, color: body.color || null },
    update: {},
  });

  // Link tag to lead (ignore if already linked)
  const existing = await prisma.salesLeadTag.findUnique({
    where: { leadId_tagId: { leadId, tagId: tag.id } },
  });
  if (!existing) {
    await prisma.salesLeadTag.create({ data: { leadId, tagId: tag.id } });
  }

  return NextResponse.json({ success: true, data: { tag, leadId } }, { status: 201 });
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

  const leadTags = await prisma.salesLeadTag.findMany({
    where: { leadId },
    include: { tag: true },
  });

  return NextResponse.json(leadTags.map((lt: any) => lt.tag), { status: 200 });
}

export async function DELETE(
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
  const { searchParams } = new URL(req.url);
  const tagId = searchParams.get('tagId');

  if (!tagId) {
    return NextResponse.json({ error: 'tagId query param required' }, { status: 400 });
  }

  await prisma.salesLeadTag.deleteMany({ where: { leadId, tagId } });

  return NextResponse.json({ success: true, message: 'Tag removed from lead' });
}