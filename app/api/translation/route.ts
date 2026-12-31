// Multi-language Content Translation
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const translationSchema = z.object({
  contentType: z.enum(['post', 'comment', 'job', 'profile', 'article']),
  contentId: z.string().uuid(),
  targetLang: z.string().length(2), // ISO 639-1 language code
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const body = await req.json();
  const validation = translationSchema.safeParse(body);
  
  if (!validation.success) {
    return NextResponse.json(
        { error: validation.error.issues  },
        { status: 400 });
  }

  const { contentType, contentId, targetLang } = validation.data;

  // Check if translation already exists (cache)
  const existingTranslation = await prisma.translation.findFirst({
    where: {
      contentType,
      contentId,
      targetLang
    }
  });

  if (existingTranslation) {
    return NextResponse.json(existingTranslation);
  }

  // Get the content to translate
  let content: string | null = null;
  
  switch (contentType) {
    case 'post':
      const post = await prisma.post.findUnique({
        where: { id: contentId },
        select: { content: true }
      });
      break;
    case 'comment':
      const comment = await prisma.comment.findUnique({
        where: { id: contentId },
        select: { content: true }
      });
      break;
    case 'job':
      const job = await prisma.job.findUnique({
        where: { id: contentId },
        select: { description: true }
      });
      break;
    case 'profile':
      const profile = await prisma.profile.findUnique({
        where: { id: contentId },
        select: { bio: true }
      });
      break;
    case 'article':
      const article = await prisma.article.findUnique({
        where: { id: contentId },
        select: { content: true }
      });
      break;
  }

  if (!content) {
    return NextResponse.json(
        { error: 'Content not found' },
        { status: 404 });
  }

  // In a real implementation, this would call a translation API (Google Translate, DeepL, etc.)
  // For now, we'll simulate a translation
  const translatedText = `[${targetLang.toUpperCase()}] ${content}`;

  // Save translation to cache
  const translation = await prisma.translation.create({
    data: {
      contentType,
      contentId,
      sourceText: content,
      sourceLang: 'en',
      targetLang,
      translatedText
    }
  });

  return NextResponse.json(translation);
}

// Get cached translations
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const contentType = searchParams.get('contentType');
  const contentId = searchParams.get('contentId');
  const targetLang = searchParams.get('targetLang');

  const where: any = {};
  if (contentType) where.contentType = contentType;
  if (contentId) where.contentId = contentId;
  if (targetLang) where.targetLang = targetLang;

  const translations = await prisma.translation.findMany({
    where,
    orderBy: { createdAt: 'desc' },

    take: 100
  });

  return NextResponse.json(translations);
}
