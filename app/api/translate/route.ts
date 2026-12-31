// Translation Service for Multilanguage Support
// NOTE: MyMemory free tier allows ~500 chars/day per IP without a registered key.
// For higher volume, register at https://mymemory.translated.net and append &key=YOUR_KEY.
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  const { text, targetLanguage, sourceLanguage } = await req.json();

  if (!text || !targetLanguage) {
    return NextResponse.json(
        { error: 'Text and target language required' },
        { status: 400 }
      );
  }

  // Supported languages
  const supportedLanguages = [
    'en', // English
    'es', // Spanish
    'fr', // French
    'de', // German
    'pt', // Portuguese
    'it', // Italian
    'ja', // Japanese
    'ko', // Korean
    'zh', // Chinese
    'ar', // Arabic
    'hi', // Hindi
    'ru', // Russian
  ];

  if (!supportedLanguages.includes(targetLanguage)) {
    return NextResponse.json(
        { error: 'Unsupported target language' },
        { status: 400 }
      );
  }

  const srcLang = sourceLanguage || 'en';

  // 1. Check DB cache (Translation unique key: sourceText + sourceLang + targetLang)
  const cached = await prisma.translation.findUnique({
    where: {
      sourceText_sourceLang_targetLang: {
        sourceText: text,
        sourceLang: srcLang,
        targetLang: targetLanguage
      }
    }
  });

  if (cached) {
    // Increment hit counter in the background; do not block response
    prisma.translation
      .update({ where: { id: cached.id }, data: { hitCount: { increment: 1 } } })
      .catch(() => {});
    return NextResponse.json({
      originalText: text,
      translatedText: cached.translatedText,
      sourceLanguage: cached.sourceLang,
      targetLanguage: cached.targetLang,
      fromCache: true
    });
  }

  // 2. Call MyMemory free translation API
  const myMemoryUrl =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${srcLang}|${targetLanguage}`;

  const apiResponse = await fetch(myMemoryUrl);
  if (!apiResponse.ok) {
    return NextResponse.json(
      { error: 'Translation service unavailable' },
      { status: 502 }
    );
  }

  const data = await apiResponse.json() as {
    responseStatus: number;
    responseDetails: string;
    responseData: { translatedText: string; detectedLanguage: string };
  };

  if (data.responseStatus !== 200) {
    return NextResponse.json(
      { error: data.responseDetails || 'Translation failed' },
      { status: 502 }
    );
  }

  const translatedText = data.responseData.translatedText;
  const detectedLanguage = data.responseData.detectedLanguage || srcLang;

  // 3. Cache the result in DB
  await prisma.translation.upsert({
    where: {
      sourceText_sourceLang_targetLang: {
        sourceText: text,
        sourceLang: detectedLanguage,
        targetLang: targetLanguage
      }
    },
    create: {
      sourceText: text,
      translatedText,
      sourceLang: detectedLanguage,
      targetLang: targetLanguage,
      contentType: 'general'
    },
    update: { translatedText }
  });

  return NextResponse.json({
    originalText: text,
    translatedText,
    sourceLanguage: detectedLanguage,
    targetLanguage,
    fromCache: false
  });
}

// Get supported languages
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  return NextResponse.json({
    supported: [
      { code: 'en', name: 'English', nativeName: 'English' },
      { code: 'es', name: 'Spanish', nativeName: 'Español' },
      { code: 'fr', name: 'French', nativeName: 'Français' },
      { code: 'de', name: 'German', nativeName: 'Deutsch' },
      { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
      { code: 'it', name: 'Italian', nativeName: 'Italiano' },
      { code: 'ja', name: 'Japanese', nativeName: '日本語' },
      { code: 'ko', name: 'Korean', nativeName: '한국어' },
      { code: 'zh', name: 'Chinese', nativeName: '中文' },
      { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
      { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
      { code: 'ru', name: 'Russian', nativeName: 'Русский' }
    ]
  });
}
