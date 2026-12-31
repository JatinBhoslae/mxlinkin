import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ badgeId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { badgeId } = await params;
    const badge = await prisma.badge.findUnique({ where: { id: badgeId }, select: { id: true } });
    if (!badge) {
      return NextResponse.json({ error: 'Badge not found' }, { status: 404 });
    }

    const shareUrl = `/badges/${badgeId}?sharedBy=${session.user.id}`;
    return NextResponse.json({ shareUrl });
  } catch (error) {
    console.error('Error sharing badge:', error);
    return NextResponse.json({ error: 'Failed to share badge' }, { status: 500 });
  }
}
