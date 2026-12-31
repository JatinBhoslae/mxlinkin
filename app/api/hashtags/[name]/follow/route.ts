import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

async function resolveHashtag(name: string) {
  const normalized = decodeURIComponent(name).toLowerCase().replace(/^#/, '');
  const byName = await prisma.hashtag.findUnique({ where: { name: normalized } });
  if (byName) return byName;

  return prisma.hashtag.create({
    data: {
      id: crypto.randomUUID(),
      name: normalized,
      usageCount: 0,
    },
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name } = await params;
  const hashtag = await resolveHashtag(name);

  await prisma.hashtagFollow.upsert({
    where: {
      hashtagId_userId: {
        hashtagId: hashtag.id,
        userId: session.user.id,
      },
    },
    create: {
      id: crypto.randomUUID(),
      hashtagId: hashtag.id,
      userId: session.user.id,
    },
    update: {},
  });

  return NextResponse.json({ success: true, isFollowing: true, hashtagId: hashtag.id });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name } = await params;
  const hashtag = await resolveHashtag(name);

  await prisma.hashtagFollow.deleteMany({
    where: {
      hashtagId: hashtag.id,
      userId: session.user.id,
    },
  });

  return NextResponse.json({ success: true, isFollowing: false, hashtagId: hashtag.id });
}
