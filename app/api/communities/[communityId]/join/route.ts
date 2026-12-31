import { NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ communityId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { communityId } = await params;
  await prisma.groupMember.upsert({
    where: { groupId_userId: { groupId: communityId, userId: session.user.id } },
    update: { status: 'ACTIVE' },
    create: { groupId: communityId, userId: session.user.id, role: 'MEMBER', status: 'ACTIVE' },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ communityId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { communityId } = await params;
  await prisma.groupMember.deleteMany({
    where: { groupId: communityId, userId: session.user.id },
  });

  return NextResponse.json({ success: true });
}
