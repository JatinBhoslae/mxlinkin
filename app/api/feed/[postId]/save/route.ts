// Saved Posts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { postId } = await params;

  // Check if post exists
  const post = await prisma.post.findUnique({
    where: { id: postId }
  });

  if (!post) {
    return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 });
  }

  // Check if already saved
  const existing = await prisma.savedPost.findFirst({
    where: {
      userId: session.user.id,
      postId
    }
  });

  if (existing) {
    return NextResponse.json({ message: 'Post already saved' });
  }

  await prisma.savedPost.create({
    data: {
      id: crypto.randomUUID(),
      userId: session.user.id,
      postId
    }
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { postId } = await params;

  await prisma.savedPost.deleteMany({
    where: {
      userId: session.user.id,
      postId
    }
  });

  return NextResponse.json({ success: true });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { postId } = await params;

  const saved = await prisma.savedPost.findFirst({
    where: {
      userId: session.user.id,
      postId
    }
  });

  return NextResponse.json({ isSaved: !!saved });
}
