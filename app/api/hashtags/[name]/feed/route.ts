import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const hashtag = await prisma.hashtag.findUnique({
    where: { name: decodeURIComponent(name).toLowerCase().replace(/^#/, '') },
    select: { name: true },
  });

  if (!hashtag) {
    return NextResponse.json({ error: 'Hashtag not found' }, { status: 404 });
  }

  const posts = await prisma.post.findMany({
    where: { hashtags: { some: { name: hashtag.name } } },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  return NextResponse.json({ posts });
}
