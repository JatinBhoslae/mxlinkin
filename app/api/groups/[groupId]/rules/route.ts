// Group Rules Management
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { groupId } = await params;
  const { title, description, order } = await req.json();

  if (!title) {
    return NextResponse.json(
        { error: 'Title required' },
        { status: 400 });
  }

  // Check if user is group admin
  const membership = await prisma.groupMember.findFirst({
    where: {
      groupId,
      userId: session.user.id,
      role: 'ADMIN'
    }
  });

  if (!membership) {
    return NextResponse.json(
        { error: 'Must be admin to manage rules' },
        { status: 403 });
  }

  const rule = await prisma.groupRule.create({
    data: {
      id: crypto.randomUUID(),
      groupId,
      title,
      description,
      order: order || 1
    }
  });

  return NextResponse.json(rule);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ groupId: string }> },
) {
  const { groupId } = await params;

  const rules = await prisma.groupRule.findMany({
    where: { groupId },

    orderBy: { order: 'asc' }
  });

  return NextResponse.json(rules);
}
