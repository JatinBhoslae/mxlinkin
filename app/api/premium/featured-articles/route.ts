// Premium Featured Articles
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const featuredArticleSchema = z.object({
  articleId: z.string().uuid(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const body = await req.json();
  const validation = featuredArticleSchema.safeParse(body);
  
  if (!validation.success) {
    return NextResponse.json(
        { error: validation.error.issues  },
        { status: 400 });
  }

  const { articleId, startDate, endDate } = validation.data;

  // Verify article exists and user owns it
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    select: { authorId: true }
  });

  if (!article) {
    return NextResponse.json(
        { error: 'Article not found' },
        { status: 404 });
  }

  if (article.authorId !== session.user.id) {
    return NextResponse.json(
        { error: 'Not authorized' },
        { status: 403 });
  }

  // Create featured article
  const featuredArticle = await prisma.featuredArticle.create({
    data: {
      articleId,
      userId: session.user.id,
      startDate: new Date(startDate),
      endDate: new Date(endDate)
    },
    include: {
      article: {
        select: {
          id: true,
          title: true,
          content: true,
          authorId: true,
          coverImage: true,
          tags: true,
          viewCount: true
        }
      }
    }
  });

  return NextResponse.json(featuredArticle);
}

// Get featured articles
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const active = searchParams.get('active');

  const now = new Date();
  
  const where: any = {};
  
  if (active === 'true') {
    where.AND = [
      {
        OR: [
          { startDate: null },
          { startDate: { lte: now } }
        ]
      },
      {
        OR: [
          { endDate: null },
          { endDate: { gte: now } }
        ]
      }
    ];
  }

  const featuredArticles = await prisma.featuredArticle.findMany({
    where,
    include: {
      article: {
        select: {
          id: true,
          title: true,
          content: true,
          authorId: true,
          coverImage: true,
          tags: true,
          viewCount: true
        }
      }
    },

    orderBy: [
      { createdAt: 'desc' }
    ],
    take: 10
  });

  return NextResponse.json(featuredArticles);
}
