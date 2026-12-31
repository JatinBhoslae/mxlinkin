// Article Comments
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const { articleId } = await params;

  const comments = await prisma.articleComment.findMany({
    where: { articleId },
    orderBy: { createdAt: 'desc' },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
  });

  return NextResponse.json({ comments });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ articleId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { articleId } = await params;
  const { content } = await req.json();

  if (!content) {
    return NextResponse.json(
        { error: 'Content required' },
        { status: 400 });
  }

  const comment = await prisma.articleComment.create({
    data: {
      id: crypto.randomUUID(),
      articleId,
      authorId: session.user.id,
      content
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true
        }
      }
    }
  });

  return NextResponse.json(comment);
}
