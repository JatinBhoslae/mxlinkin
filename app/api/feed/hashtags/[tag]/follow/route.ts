// Hashtag Follow/Unfollow
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ tag: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { tag } = await params;
  const hashtagName = decodeURIComponent(tag).toLowerCase().replace(/^#/, '');

  // Find or create the hashtag
  let hashtag = await prisma.hashtag.findUnique({
    where: { name: hashtagName }
  });

  if (!hashtag) {
    hashtag = await prisma.hashtag.create({
      data: {
        id: crypto.randomUUID(),
        name: hashtagName,
        usageCount: 0
      }
    });
  }

  // Check if already following
  const existing = await prisma.hashtagFollow.findUnique({
    where: {
      hashtagId_userId: {
        hashtagId: hashtag.id,
        userId: session.user.id
      }
    }
  });

  if (existing) {
    return NextResponse.json({ message: 'Already following this hashtag' });
  }

  await prisma.hashtagFollow.create({
    data: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      hashtagId: hashtag.id
    }
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ tag: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { tag } = await params;
  const hashtagName = decodeURIComponent(tag).toLowerCase().replace(/^#/, '');

  // Find the hashtag
  const hashtag = await prisma.hashtag.findUnique({
    where: { name: hashtagName }
  });

  if (!hashtag) {
    return NextResponse.json({ success: true }); // Already not following
  }

  await prisma.hashtagFollow.deleteMany({
    where: {
      userId: session.user.id,
      hashtagId: hashtag.id
    }
  });

  return NextResponse.json({ success: true });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ tag: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { tag } = await params;
  const hashtagName = decodeURIComponent(tag).toLowerCase().replace(/^#/, '');

  // Find the hashtag
  const hashtag = await prisma.hashtag.findUnique({
    where: { name: hashtagName }
  });

  if (!hashtag) {
    return NextResponse.json({ isFollowing: false });
  }

  const isFollowing = await prisma.hashtagFollow.findUnique({
    where: {
      hashtagId_userId: {
        hashtagId: hashtag.id,
        userId: session.user.id
      }
    }
  });

  return NextResponse.json({ isFollowing: !!isFollowing });
}
