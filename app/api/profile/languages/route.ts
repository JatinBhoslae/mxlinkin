// QA remediation: recognized language names and persistence.
import { knownLanguage } from '@/lib/profile-catalog'
// Profile Languages API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const languageSchema = z.object({
  language: z.string().trim().min(1, 'Language is required').max(100).refine(v => Boolean(knownLanguage(v)), 'Choose a recognized language').transform(v => knownLanguage(v)!),
  proficiency: z.enum(['ELEMENTARY', 'LIMITED_WORKING', 'PROFESSIONAL_WORKING', 'FULL_PROFESSIONAL', 'NATIVE_BILINGUAL'])
});

// QA remediation (POST): recognized language names and persistence.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = languageSchema.parse(body);

    const duplicate = await prisma.profileLanguage.findFirst({ where: { userId: session.user.id, language: { equals: validated.language, mode: 'insensitive' } } })
    if (duplicate) return NextResponse.json({ error: 'Language already added' }, { status: 409 });
    const language = await prisma.profileLanguage.create({
      data: {
        userId: session.user.id,
        language: validated.language,
        proficiency: validated.proficiency
      }
    });

    return NextResponse.json(language, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error creating language:', error);
    return NextResponse.json(
        { error: 'Failed to create language' },
        { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const languages = await prisma.profileLanguage.findMany({
      where: { userId: session.user.id },

      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(languages, { status: 200 });
  } catch (error) {
    console.error('Error fetching languages:', error);
    return NextResponse.json(
        { error: 'Failed to fetch languages' },
        { status: 500 });
  }
}
