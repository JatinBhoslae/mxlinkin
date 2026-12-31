import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; postId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: companyId, postId } = await params;
    const body = await req.json().catch(() => null);
    if (body?.type !== 'LIKE') {
      return NextResponse.json({ error: 'Invalid reaction type' }, { status: 400 });
    }

    const post = await prisma.companyPost.findFirst({
      where: { id: postId, companyId },
      select: { id: true },
    });
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const where = {
      postId_userId: {
        postId,
        userId: session.user.id,
      },
    };
    const existing = await prisma.companyPostReaction.findUnique({ where });
    let isLiked = true;

    if (existing?.type === 'LIKE') {
      await prisma.companyPostReaction.delete({ where });
      isLiked = false;
    } else if (existing) {
      await prisma.companyPostReaction.update({
        where,
        data: { type: 'LIKE' },
      });
    } else {
      await prisma.companyPostReaction.create({
        data: {
          postId,
          userId: session.user.id,
          type: 'LIKE',
        },
      });
    }

    const likesCount = await prisma.companyPostReaction.count({
      where: { postId, type: 'LIKE' },
    });

    return NextResponse.json({ isLiked, likesCount });
  } catch (error) {
    console.error('Company post reaction POST error:', error);
    return NextResponse.json({ error: 'Failed to update reaction' }, { status: 500 });
  }
}
