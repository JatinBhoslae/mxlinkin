// QA remediation: project date validation.
import { validDateRange } from '@/lib/qa-validation'
// Individual Project API
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/api-auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

const updateProjectSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  url: z.string().url().optional().or(z.literal('')),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  currentlyWorking: z.boolean().optional(),
  associatedWith: z.string().optional()
});

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { projectId } = await params;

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

    // Check if project exists and belongs to user
    const existingProject = await prisma.profileProject.findUnique({
      where: { id: projectId }
    });

    if (!existingProject) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 });
    }

    if (existingProject.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    await prisma.profileProject.delete({
      where: { id: projectId }
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
        { error: 'Failed to delete project' },
        { status: 500 });
  }
}

// QA remediation (PATCH): project date validation.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 });
  }

  try {
    const { projectId } = await params;
    const body = await req.json();
    const validated = updateProjectSchema.parse(body);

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

    // Check if project exists and belongs to user
    const existingProject = await prisma.profileProject.findUnique({
      where: { id: projectId }
    });

    if (!existingProject) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 });
    }

    if (existingProject.profileId !== profile.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 });
    }

    // Build update data
    if (!validDateRange(validated.startDate === undefined ? existingProject.startDate : validated.startDate, (validated.currentlyWorking ?? existingProject.currentlyWorking) ? null : (validated.endDate === undefined ? existingProject.endDate : validated.endDate))) return NextResponse.json({ error: 'End date cannot be earlier than start date, and dates must be valid.' }, { status: 400 })
    const updateData: any = {};
    if (validated.name !== undefined) updateData.name = validated.name;
    if (validated.description !== undefined) updateData.description = validated.description || null;
    if (validated.url !== undefined) updateData.url = validated.url || null;
    if (validated.startDate !== undefined) {
      updateData.startDate = validated.startDate ? new Date(validated.startDate) : null;
    }
    if (validated.endDate !== undefined) {
      updateData.endDate = validated.endDate ? new Date(validated.endDate) : null;
    }
    if (validated.currentlyWorking !== undefined) updateData.currentlyWorking = validated.currentlyWorking;
    if (validated.associatedWith !== undefined) updateData.associatedWith = validated.associatedWith || null;

    if (validated.currentlyWorking ?? existingProject.currentlyWorking) updateData.endDate = null;
    const updated = await prisma.profileProject.update({
      where: { id: projectId },

      data: updateData
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.issues   },
        { status: 400 });
    }
    console.error('Error updating project:', error);
    return NextResponse.json(
        { error: 'Failed to update project' },
        { status: 500 });
  }
}
