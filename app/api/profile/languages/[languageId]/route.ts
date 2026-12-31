// Delete/Update Language
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateLanguageSchema = z.object({
  language: z.string().min(1, 'Language is required').optional(),
  proficiency: z.enum(['ELEMENTARY', 'LIMITED_WORKING', 'PROFESSIONAL_WORKING', 'FULL_PROFESSIONAL', 'NATIVE_BILINGUAL']).optional()
});

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ languageId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { languageId } = await params;

    // Verify ownership before deleting
    const language = await prisma.profileLanguage.findUnique({
      where: { id: languageId },
      select: { userId: true }
    });

    if (!language) {
      return NextResponse.json(
        { error: 'Language not found' },
        { status: 404 });
    }

    if (language.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.profileLanguage.delete({
      where: { id: languageId }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting language:', error);
    return NextResponse.json(
        { error: 'Failed to delete language' },
        { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ languageId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { languageId } = await params;
    const body = await req.json();
    const validated = updateLanguageSchema.parse(body);

    // Verify ownership before updating
    const language = await prisma.profileLanguage.findUnique({
      where: { id: languageId },
      select: { userId: true }
    });

    if (!language) {
      return NextResponse.json(
        { error: 'Language not found' },
        { status: 404 });
    }

    if (language.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    const updated = await prisma.profileLanguage.update({
      where: { id: languageId },

      data: validated
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating language:', error);
    return NextResponse.json(
        { error: 'Failed to update language' },
        { status: 500 });
  }
}
