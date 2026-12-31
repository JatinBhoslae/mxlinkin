// Individual Honor/Award API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateHonorSchema = z.object({
  title: z.string().min(1).optional(),
  issuer: z.string().min(1).optional(),
  issueDate: z.string().optional(),
  description: z.string().optional()
});

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ honorId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { honorId } = await params;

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

    // Check if honor exists and belongs to user
    const existingHonor = await prisma.profileHonor.findUnique({
      where: { id: honorId }
    });

    if (!existingHonor) {
      return NextResponse.json(
        { error: 'Honor not found' },
        { status: 404 });
    }

    if (existingHonor.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.profileHonor.delete({
      where: { id: honorId }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting honor:', error);
    return NextResponse.json(
        { error: 'Failed to delete honor' },
        { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ honorId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { honorId } = await params;
    const body = await req.json();
    const validated = updateHonorSchema.parse(body);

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

    // Check if honor exists and belongs to user
    const existingHonor = await prisma.profileHonor.findUnique({
      where: { id: honorId }
    });

    if (!existingHonor) {
      return NextResponse.json(
        { error: 'Honor not found' },
        { status: 404 });
    }

    if (existingHonor.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    // Build update data
    const updateData: any = {};
    if (validated.title !== undefined) updateData.title = validated.title;
    if (validated.issuer !== undefined) updateData.issuer = validated.issuer;
    if (validated.issueDate !== undefined) {
      updateData.issueDate = validated.issueDate ? new Date(validated.issueDate) : null;
    }
    if (validated.description !== undefined) updateData.description = validated.description || null;

    const updated = await prisma.profileHonor.update({
      where: { id: honorId },

      data: updateData
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating honor:', error);
    return NextResponse.json(
        { error: 'Failed to update honor' },
        { status: 500 });
  }
}
