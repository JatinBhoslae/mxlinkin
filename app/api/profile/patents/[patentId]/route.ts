// Individual Patent API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updatePatentSchema = z.object({
  title: z.string().min(1).optional(),
  patentOffice: z.string().min(1).optional(),
  patentNumber: z.string().min(1).optional(),
  issueDate: z.string().optional(),
  applicationNumber: z.string().optional(),
  description: z.string().optional(),
  url: z.string().url().optional().or(z.literal('')),
  inventors: z.string().optional(),
  status: z.string().optional()
});

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ patentId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { patentId } = await params;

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

    // Check if patent exists and belongs to user
    const existingPatent = await prisma.profilePatent.findUnique({
      where: { id: patentId }
    });

    if (!existingPatent) {
      return NextResponse.json(
        { error: 'Patent not found' },
        { status: 404 });
    }

    if (existingPatent.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.profilePatent.delete({
      where: { id: patentId }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting patent:', error);
    return NextResponse.json(
        { error: 'Failed to delete patent' },
        { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ patentId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { patentId } = await params;
    const body = await req.json();
    const validated = updatePatentSchema.parse(body);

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

    // Check if patent exists and belongs to user
    const existingPatent = await prisma.profilePatent.findUnique({
      where: { id: patentId }
    });

    if (!existingPatent) {
      return NextResponse.json(
        { error: 'Patent not found' },
        { status: 404 });
    }

    if (existingPatent.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    // Build update data
    const updateData: any = {};
    if (validated.title !== undefined) updateData.title = validated.title;
    if (validated.patentOffice !== undefined) updateData.patentOffice = validated.patentOffice;
    if (validated.patentNumber !== undefined) updateData.patentNumber = validated.patentNumber;
    if (validated.issueDate !== undefined) {
      updateData.issueDate = validated.issueDate ? new Date(validated.issueDate) : null;
    }
    if (validated.applicationNumber !== undefined) updateData.applicationNumber = validated.applicationNumber || null;
    if (validated.description !== undefined) updateData.description = validated.description || null;
    if (validated.url !== undefined) updateData.url = validated.url || null;
    if (validated.inventors !== undefined) updateData.inventors = validated.inventors || null;
    if (validated.status !== undefined) updateData.status = validated.status;

    const updated = await prisma.profilePatent.update({
      where: { id: patentId },

      data: updateData
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating patent:', error);
    return NextResponse.json(
        { error: 'Failed to update patent' },
        { status: 500 });
  }
}
