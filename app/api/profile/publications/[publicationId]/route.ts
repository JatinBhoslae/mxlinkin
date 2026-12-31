// Individual Publication API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updatePublicationSchema = z.object({
  title: z.string().min(1).optional(),
  publisher: z.string().min(1).optional(),
  publicationDate: z.string().optional(),
  publicationUrl: z.string().url().optional().or(z.literal('')),
  description: z.string().optional(),
  authors: z.string().optional()
});

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ publicationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { publicationId } = await params;

    // Get user's profile
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    // Check if publication exists and belongs to user
    const existingPublication = await prisma.profilePublication.findUnique({
      where: { id: publicationId }
    });

    if (!existingPublication) {
      return NextResponse.json(
        { error: 'Publication not found' },
        { status: 404 });
    }

    if (existingPublication.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.profilePublication.delete({
      where: { id: publicationId }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting publication:', error);
    return NextResponse.json(
        { error: 'Failed to delete publication' },
        { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ publicationId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { publicationId } = await params;
    const body = await req.json();
    const validated = updatePublicationSchema.parse(body);

    // Get user's profile
    const profile = await prisma.profile.findUnique({
      where: { userId: session.user.id },
      select: { id: true }
    });

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 });
    }

    // Check if publication exists and belongs to user
    const existingPublication = await prisma.profilePublication.findUnique({
      where: { id: publicationId }
    });

    if (!existingPublication) {
      return NextResponse.json(
        { error: 'Publication not found' },
        { status: 404 });
    }

    if (existingPublication.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    // Build update data
    const updateData: any = {};
    if (validated.title !== undefined) updateData.title = validated.title;
    if (validated.publisher !== undefined) updateData.publisher = validated.publisher;
    if (validated.publicationDate !== undefined) {
      updateData.publicationDate = validated.publicationDate ? new Date(validated.publicationDate) : null;
    }
    if (validated.publicationUrl !== undefined) updateData.publicationUrl = validated.publicationUrl || null;
    if (validated.description !== undefined) updateData.description = validated.description || null;
    if (validated.authors !== undefined) updateData.authors = validated.authors || null;

    const updated = await prisma.profilePublication.update({
      where: { id: publicationId },

      data: updateData
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating publication:', error);
    return NextResponse.json(
        { error: 'Failed to update publication' },
        { status: 500 });
  }
}